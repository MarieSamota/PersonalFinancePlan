const { Op } = require("sequelize");
const db = require("../models/index");
const { today } = require("../utils/dates");
const { escapeLike } = require("../utils/escapeLike");
const HttpError = require("../utils/httpError");
const { emitTeamTransaction } = require("../socket/teams.handlers");
const { userRoom } = require("../socket/rooms");

const { Transaction, Team } = db;

function buildTransactionData(body) {
  return {
    amount: body.amount,
    type: body.type,
    category: body.category,
    date: body.date ?? today(),
    description: body.description ?? "",
    isRecurring: body.isRecurring ?? false,
    teamId: body.teamId ?? null,
  };
}

async function checkTeam(teamId, userId) {
  if (teamId && !(await Team.findForMember(teamId, userId))) {
    throw new HttpError(404, "Команда не найдена");
  }
}

async function checkStillMember(transaction, userId) {
  if (
    transaction.teamId &&
    !(await Team.findForMember(transaction.teamId, userId))
  ) {
    throw new HttpError(
      403,
      "Расход относится к команде, в которой вас больше нет",
    );
  }
}

async function findOwn(req) {
  const transaction = await Transaction.findOne({
    where: { id: Number(req.params.id), userId: req.user.id },
  });
  if (!transaction) {
    throw new HttpError(404, "Транзакция не найдена");
  }
  return transaction;
}

async function notifyTeams(req, oldTeamId, transaction, deleted = false) {
  const io = req.app.get("io");
  const user = { id: req.user.id, email: req.user.email };
  const newTeamId = deleted ? null : transaction.teamId;
  if (oldTeamId && oldTeamId !== newTeamId) {
    await emitTeamTransaction(io, oldTeamId, "deleted", transaction, user);
  }
  if (newTeamId) {
    const action = oldTeamId === newTeamId ? "updated" : "created";
    await emitTeamTransaction(io, newTeamId, action, transaction, user);
  }
  io?.to(userRoom(req.user.id)).emit("user:changed", { scope: "transactions" });
}

async function getAll(req, res) {
  const { type, category, search } = req.validatedQuery;

  const where = { userId: req.user.id };
  if (type !== undefined) {
    where.type = type;
  }
  if (category !== undefined) {
    where.category = { [Op.iLike]: escapeLike(category) };
  }
  if (search) {
    const pattern = `%${escapeLike(search)}%`;
    where[Op.or] = [
      { category: { [Op.iLike]: pattern } },
      { description: { [Op.iLike]: pattern } },
    ];
  }

  const transactions = await Transaction.findAll({
    where,
    order: [["id", "ASC"]],
  });
  res.status(200).json(transactions);
}

async function getOne(req, res) {
  res.status(200).json(await findOwn(req));
}

async function create(req, res) {
  const data = buildTransactionData(req.body);
  await checkTeam(data.teamId, req.user.id);
  const created = await Transaction.create({ ...data, userId: req.user.id });
  await notifyTeams(req, null, created);
  res.status(201).json(created);
}

async function update(req, res) {
  const transaction = await findOwn(req);
  await checkStillMember(transaction, req.user.id);
  const data = buildTransactionData(req.body);
  await checkTeam(data.teamId, req.user.id);
  const oldTeamId = transaction.teamId;
  await transaction.update(data);
  await notifyTeams(req, oldTeamId, transaction);
  res.status(200).json(transaction);
}

async function remove(req, res) {
  const transaction = await findOwn(req);
  await checkStillMember(transaction, req.user.id);
  await transaction.destroy();
  await notifyTeams(req, transaction.teamId, transaction, true);
  res.status(204).end();
}

module.exports = { getAll, getOne, create, update, remove };
