const { Op } = require("sequelize");
const db = require("../models/index");

const { Goal, GoalContribution, sequelize } = db;

const GOAL_FIELDS = ["title", "targetAmount", "deadline", "tags"];
const CONTRIBUTION_FIELDS = ["amount", "date", "note"];

function pick(body, fields) {
  const data = {};
  for (const field of fields) {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  }
  return data;
}

function normalizeTag(tag) {
  return String(tag).trim().toLowerCase();
}

function goalData(body) {
  const data = pick(body, GOAL_FIELDS);
  if (data.tags !== undefined) {
    data.tags = [...new Set(data.tags.map(normalizeTag))];
  }
  return data;
}

function escapeLike(text) {
  return text.replace(/[\\%_]/g, "\\$&");
}

function savedAmountCompare(operator) {
  return sequelize.literal(
    `(SELECT COALESCE(SUM("amount"), 0) FROM "GoalContributions" WHERE "GoalContributions"."goalId" = "Goal"."id") ${operator} "Goal"."targetAmount"`,
  );
}

function goalNotFound(res) {
  return res.status(404).json({ error: "Цель не найдена" });
}

async function getAll(req, res) {
  const { tag, search, status, page, limit } = req.validatedQuery;

  const where = { userId: req.user.id };
  if (tag !== undefined) {
    where.tags = { [Op.contains]: [normalizeTag(tag)] };
  }
  if (search) {
    where.title = { [Op.iLike]: `%${escapeLike(search)}%` };
  }
  if (status !== undefined) {
    where[Op.and] = [savedAmountCompare(status === "reached" ? ">=" : "<")];
  }

  const { rows, count } = await Goal.findAndCountAll({
    where,
    include: "contributions",
    distinct: true,
    order: [
      ["deadline", "ASC"],
      ["createdAt", "ASC"],
      ["contributions", "id", "ASC"],
    ],
    limit,
    offset: (page - 1) * limit,
  });

  res.status(200).json({ goals: rows, total: count, page, limit });
}

async function stats(req, res) {
  const months = await GoalContribution.findAll({
    attributes: [
      [
        sequelize.fn("to_char", sequelize.col("GoalContribution.date"), "YYYY-MM"),
        "month",
      ],
      [sequelize.fn("SUM", sequelize.col("GoalContribution.amount")), "total"],
      [sequelize.fn("COUNT", sequelize.col("GoalContribution.id")), "count"],
    ],
    include: {
      association: "goal",
      attributes: [],
      where: { userId: req.user.id },
    },
    group: ["month"],
    order: [[sequelize.literal('"month"'), "ASC"]],
    raw: true,
  });

  res.status(200).json(
    months.map((m) => ({
      month: m.month,
      total: Number(m.total),
      count: Number(m.count),
    })),
  );
}

async function getOne(req, res) {
  const id = Number(req.params.id);

  const goal = await Goal.findOwn(id, req.user.id);
  if (!goal) {
    return goalNotFound(res);
  }

  res.status(200).json(goal);
}

async function create(req, res) {
  const created = await Goal.create({
    ...goalData(req.body),
    userId: req.user.id,
  });
  const goal = await Goal.findOwn(created.id, req.user.id);
  res.status(201).json(goal);
}

async function update(req, res) {
  const id = Number(req.params.id);

  const goal = await Goal.findOwn(id, req.user.id);
  if (!goal) {
    return goalNotFound(res);
  }

  await goal.update(goalData(req.body));
  res.status(200).json(goal);
}

async function remove(req, res) {
  const id = Number(req.params.id);

  const goal = await Goal.findOwn(id, req.user.id);
  if (!goal) {
    return goalNotFound(res);
  }

  await goal.destroy();
  res.status(200).json(goal);
}

async function addContribution(req, res) {
  const id = Number(req.params.id);

  const goal = await Goal.findOwn(id, req.user.id);
  if (!goal) {
    return goalNotFound(res);
  }

  await GoalContribution.create({
    ...pick(req.body, CONTRIBUTION_FIELDS),
    goalId: goal.id,
  });
  res.status(201).json(await Goal.findOwn(id, req.user.id));
}

async function updateContribution(req, res) {
  const id = Number(req.params.id);
  const contributionId = Number(req.params.contributionId);

  const goal = await Goal.findOwn(id, req.user.id);
  const contribution = goal?.contributions.find((c) => c.id === contributionId);
  if (!contribution) {
    return res.status(404).json({ error: "Цель или взнос не найдены" });
  }

  await contribution.update(pick(req.body, CONTRIBUTION_FIELDS));
  res.status(200).json(goal);
}

async function removeContribution(req, res) {
  const id = Number(req.params.id);
  const contributionId = Number(req.params.contributionId);

  const goal = await Goal.findOwn(id, req.user.id);
  const contribution = goal?.contributions.find((c) => c.id === contributionId);
  if (!contribution) {
    return res.status(404).json({ error: "Цель или взнос не найдены" });
  }

  await contribution.destroy();
  res.status(200).json(await Goal.findOwn(id, req.user.id));
}

async function addTag(req, res) {
  const id = Number(req.params.id);

  const tag = normalizeTag(req.body.tag);
  const goal = await Goal.findOwn(id, req.user.id);
  if (!goal) {
    return goalNotFound(res);
  }

  if (!goal.tags.includes(tag)) {
    await goal.update({ tags: [...goal.tags, tag] });
  }
  res.status(200).json(goal);
}

async function removeTag(req, res) {
  const id = Number(req.params.id);

  const tag = normalizeTag(req.params.tag);

  const goal = await Goal.findOwn(id, req.user.id);
  if (!goal || !goal.tags.includes(tag)) {
    return res.status(404).json({ error: "Цель или тег не найдены" });
  }

  await goal.update({ tags: goal.tags.filter((t) => t !== tag) });
  res.status(200).json(goal);
}

module.exports = {
  getAll,
  stats,
  getOne,
  create,
  update,
  remove,
  addContribution,
  updateContribution,
  removeContribution,
  addTag,
  removeTag,
};
