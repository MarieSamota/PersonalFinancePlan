const { Op } = require("sequelize");
const db = require("../models/index");
const HttpError = require("../utils/httpError");
const { escapeLike } = require("../utils/escapeLike");
const { budgetRange, rangesOverlap } = require("../utils/months");
const { budgetDto, budgetOverview } = require("../utils/budgetOverview");
const { emitTeamBudgets } = require("../socket/teams.handlers");
const { userRoom } = require("../socket/rooms");

const { Budget, Team, User, sequelize } = db;

const OWNER_ONLY = "Лимиты команды задаёт создатель";

async function findBudget(id, userId) {
  const budget = await Budget.findByPk(id, { include: "team" });
  const visible =
    budget &&
    (budget.userId === userId ||
      (budget.teamId && (await Team.findForMember(budget.teamId, userId))));
  if (!visible) {
    throw new HttpError(404, "Лимит не найден");
  }
  return budget;
}

async function findEditable(id, userId) {
  const budget = await findBudget(id, userId);
  if (budget.teamId && budget.team.ownerId !== userId) {
    throw new HttpError(403, OWNER_ONLY);
  }
  return budget;
}

function ownerOf(budget) {
  return budget.teamId ? { teamId: budget.teamId } : { userId: budget.userId };
}

async function lockOwner(owner, transaction) {
  const options = { transaction, lock: transaction.LOCK.UPDATE };
  await (owner.teamId
    ? Team.findByPk(owner.teamId, options)
    : User.findByPk(owner.userId, options));
}

async function checkOverlap(owner, data, exceptId, transaction) {
  const where = {
    ...owner,
    category: { [Op.iLike]: escapeLike(data.category) },
  };
  if (exceptId) {
    where.id = { [Op.ne]: exceptId };
  }
  const others = await Budget.findAll({ where, transaction });
  const range = budgetRange(data);
  if (others.some((other) => rangesOverlap(range, budgetRange(other)))) {
    throw new HttpError(409, "Для этой категории лимит на этот период уже есть");
  }
}

async function getAll(req, res) {
  const { teamId } = req.validatedQuery;
  let canEdit = true;
  if (teamId !== undefined) {
    const team = await Team.findForMember(teamId, req.user.id);
    if (!team) {
      throw new HttpError(404, "Команда не найдена");
    }
    canEdit = team.ownerId === req.user.id;
  }
  const overview = await budgetOverview(
    teamId !== undefined ? { teamId } : { userId: req.user.id },
  );
  res.status(200).json({ ...overview, canEdit });
}

async function getOne(req, res) {
  const budget = await findBudget(Number(req.params.id), req.user.id);
  res.status(200).json(await budgetDto(budget));
}

async function create(req, res) {
  const { teamId, ...data } = req.body;
  let owner = { userId: req.user.id };
  if (teamId) {
    const team = await Team.findForMember(teamId, req.user.id);
    if (!team) {
      throw new HttpError(404, "Команда не найдена");
    }
    if (team.ownerId !== req.user.id) {
      throw new HttpError(403, OWNER_ONLY);
    }
    owner = { teamId };
  }

  const budget = await sequelize.transaction(async (transaction) => {
    await lockOwner(owner, transaction);
    await checkOverlap(owner, data, null, transaction);
    return Budget.create({ ...data, ...owner }, { transaction });
  });

  if (budget.teamId) {
    await emitTeamBudgets(req.app.get("io"), budget.teamId);
  } else {
    req.app.get("io")?.to(userRoom(req.user.id)).emit("user:changed", { scope: "budgets" });
  }
  res.status(201).json(await budgetDto(budget));
}

async function update(req, res) {
  const { version, ...data } = req.body;
  const budget = await findEditable(Number(req.params.id), req.user.id);
  const owner = ownerOf(budget);

  const updated = await sequelize.transaction(async (transaction) => {
    await lockOwner(owner, transaction);
    const [count, rows] = await Budget.update(
      { ...data, version: version + 1 },
      { where: { id: budget.id, version }, returning: true, transaction },
    );
    if (count === 0) {
      throw new HttpError(409, "Лимит уже изменён");
    }
    await checkOverlap(owner, rows[0], budget.id, transaction);
    return rows[0];
  });

  if (updated.teamId) {
    await emitTeamBudgets(req.app.get("io"), updated.teamId);
  } else {
    req.app.get("io")?.to(userRoom(req.user.id)).emit("user:changed", { scope: "budgets" });
  }
  res.status(200).json(await budgetDto(updated));
}

async function remove(req, res) {
  const budget = await findEditable(Number(req.params.id), req.user.id);
  await budget.destroy();
  if (budget.teamId) {
    await emitTeamBudgets(req.app.get("io"), budget.teamId);
  } else {
    req.app.get("io")?.to(userRoom(req.user.id)).emit("user:changed", { scope: "budgets" });
  }
  res.status(204).end();
}

module.exports = { getAll, getOne, create, update, remove };
