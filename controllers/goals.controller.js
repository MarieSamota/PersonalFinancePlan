const { Op } = require("sequelize");
const db = require("../models/index");
const HttpError = require("../utils/httpError");
const { escapeLike } = require("../utils/escapeLike");
const { withInviteCode } = require("../utils/inviteCode");
const {
  GOAL_COLORS,
  contributionEventText,
  purchaseEventText,
} = require("../utils/goals");
const {
  findGoalDetail,
  goalDetail,
  roleOf,
  messageView,
} = require("../utils/goalView");
const { goalRoom, userRoom } = require("../socket/rooms");
const { MAX_TAGS } = require("../validators/goal.schema");

const { Goal, GoalMember, GoalContribution, GoalItem, GoalMessage, sequelize } =
  db;

function normalizeTag(tag) {
  return tag.trim().toLowerCase();
}

function goalData(body) {
  const data = { ...body };
  if (data.tags !== undefined) {
    data.tags = [...new Set(data.tags.map(normalizeTag))];
  }
  return data;
}

function savedAmountCompare(operator) {
  return sequelize.literal(
    `((SELECT COALESCE(SUM("amount"), 0) FROM "GoalContributions" WHERE "GoalContributions"."goalId" = "Goal"."id") + (SELECT COALESCE(SUM("boughtAmount"), 0) FROM "GoalItems" WHERE "GoalItems"."goalId" = "Goal"."id")) ${operator} "Goal"."targetAmount"`,
  );
}

async function memberGoal(req) {
  const membership = await GoalMember.findOne({
    where: { goalId: Number(req.params.id), userId: req.user.id },
    include: "goal",
  });
  if (!membership) {
    throw new HttpError(404, "Цель не найдена");
  }
  return membership.goal;
}

function requireOwner(goal, req, message) {
  if (goal.userId !== req.user.id) {
    throw new HttpError(403, message);
  }
}

async function findContribution(goal, req) {
  const contribution = await GoalContribution.findOne({
    where: { id: Number(req.params.contributionId), goalId: goal.id },
  });
  if (!contribution) {
    throw new HttpError(404, "Взнос не найден");
  }
  return contribution;
}

async function findItem(goal, req) {
  const item = await GoalItem.findOne({
    where: { id: Number(req.params.itemId), goalId: goal.id },
  });
  if (!item) {
    throw new HttpError(404, "Статья не найдена");
  }
  return item;
}

function requireItemAuthor(goal, item, req, message) {
  if (item.addedById !== req.user.id) {
    requireOwner(goal, req, message);
  }
}

function notifyUser(req, scope = "goals") {
  req.app.get("io")?.to(userRoom(req.user.id)).emit("user:changed", { scope });
}

async function publish(req, goalId, action) {
  const io = req.app.get("io");
  const goal = await findGoalDetail(goalId);
  if (!goal) {
    throw new HttpError(404, "Цель не найдена");
  }
  const view = goalDetail(goal, io);
  if (action) {
    io?.to(goalRoom(goalId)).emit("goal:updated", {
      action,
      userId: req.user.id,
      goal: view,
    });
  }
  notifyUser(req);
  return { ...view, role: roleOf(goal, req.user.id) };
}

async function withEvent(req, goal, action) {
  const message = await sequelize.transaction(async (transaction) => {
    const text = await action(transaction);
    if (!goal.isShared) {
      return null;
    }
    return GoalMessage.create(
      { goalId: goal.id, userId: req.user.id, type: "event", text },
      { transaction },
    );
  });
  if (message) {
    req.app
      .get("io")
      ?.to(goalRoom(goal.id))
      .emit("goal:message", messageView(message, req.user.email));
  }
}

function createGoal(data, isShared) {
  return withInviteCode((inviteCode) =>
    sequelize.transaction(async (transaction) => {
      const goal = await Goal.create(
        { ...data, inviteCode: isShared ? inviteCode : null },
        { transaction },
      );
      if (data.color === undefined) {
        await goal.update(
          { color: GOAL_COLORS[goal.id % GOAL_COLORS.length] },
          { transaction },
        );
      }
      await GoalMember.create(
        { goalId: goal.id, userId: data.userId },
        { transaction },
      );
      return goal;
    }),
  );
}

async function getAll(req, res) {
  const { tag, search, status, page, limit } = req.validatedQuery;

  const where = {
    id: {
      [Op.in]: sequelize.literal(
        `(SELECT "goalId" FROM "GoalMembers" WHERE "userId" = ${sequelize.escape(req.user.id)})`,
      ),
    },
  };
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
    include: [
      { association: "contributions", separate: true, order: [["id", "ASC"]] },
      { association: "items", separate: true, order: [["id", "ASC"]] },
    ],
    order: [
      ["deadline", "ASC"],
      ["createdAt", "ASC"],
      ["id", "ASC"],
    ],
    limit,
    offset: (page - 1) * limit,
  });

  res.status(200).json({
    goals: rows.map((goal) => ({
      ...goal.toJSON(),
      role: roleOf(goal, req.user.id),
    })),
    total: count,
    page,
    limit,
  });
}

async function stats(req, res) {
  const months = await GoalContribution.findAll({
    attributes: [
      [sequelize.fn("to_char", sequelize.col("date"), "YYYY-MM"), "month"],
      [sequelize.fn("SUM", sequelize.col("amount")), "total"],
      [sequelize.fn("COUNT", sequelize.col("id")), "count"],
    ],
    where: { userId: req.user.id },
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
  const goal = await memberGoal(req);
  res.status(200).json(await publish(req, goal.id));
}

async function create(req, res) {
  const { isShared, ...data } = goalData(req.body);
  const goal = await createGoal({ ...data, userId: req.user.id }, isShared);
  res.status(201).json(await publish(req, goal.id));
}

async function update(req, res) {
  const goal = await memberGoal(req);
  requireOwner(goal, req, "Изменить цель может только её создатель");
  await goal.update(goalData(req.body));
  res.status(200).json(await publish(req, goal.id, "goal-updated"));
}

async function remove(req, res) {
  const goal = await memberGoal(req);
  requireOwner(goal, req, "Удалить цель может только её создатель");
  await goal.destroy();

  const io = req.app.get("io");
  const room = goalRoom(goal.id);
  io?.to(room).emit("goal:deleted", { goalId: goal.id, userId: req.user.id });
  io?.in(room).socketsLeave(room);
  notifyUser(req);
  res.status(204).end();
}

async function join(req, res) {
  const goal = await Goal.findOne({ where: { inviteCode: req.body.code } });
  if (!goal) {
    throw new HttpError(404, "Цель с таким кодом не найдена");
  }
  const [, created] = await GoalMember.findOrCreate({
    where: { goalId: goal.id, userId: req.user.id },
  });
  if (!created) {
    throw new HttpError(409, "Вы уже участник этой цели");
  }
  res.status(200).json(await publish(req, goal.id, "member-joined"));
}

async function leave(req, res) {
  const goal = await memberGoal(req);
  if (goal.userId === req.user.id) {
    throw new HttpError(
      403,
      "Создатель не может выйти из цели, её можно только удалить",
    );
  }
  await GoalMember.destroy({
    where: { goalId: goal.id, userId: req.user.id },
  });
  const io = req.app.get("io");
  io?.in(userRoom(req.user.id)).socketsLeave(goalRoom(goal.id));
  io?.to(userRoom(req.user.id)).emit("goal:left", { goalId: goal.id });
  await publish(req, goal.id, "member-left");
  res.status(204).end();
}

async function addContribution(req, res) {
  const goal = await memberGoal(req);
  await withEvent(req, goal, async (transaction) => {
    const contribution = await GoalContribution.create(
      { ...req.body, goalId: goal.id, userId: req.user.id },
      { transaction },
    );
    return contributionEventText(contribution.amount);
  });
  res.status(201).json(await publish(req, goal.id, "contribution-added"));
}

async function updateContribution(req, res) {
  const goal = await memberGoal(req);
  const contribution = await findContribution(goal, req);
  if (contribution.userId !== req.user.id) {
    throw new HttpError(403, "Изменить взнос может только тот, кто его внёс");
  }
  await contribution.update(req.body);
  res.status(200).json(await publish(req, goal.id, "contribution-updated"));
}

async function removeContribution(req, res) {
  const goal = await memberGoal(req);
  const contribution = await findContribution(goal, req);
  if (contribution.userId !== req.user.id) {
    throw new HttpError(403, "Удалить взнос может только тот, кто его внёс");
  }
  await contribution.destroy();
  res.status(200).json(await publish(req, goal.id, "contribution-removed"));
}

async function addTag(req, res) {
  const tag = normalizeTag(req.body.tag);
  const goal = await memberGoal(req);
  requireOwner(goal, req, "Изменить цель может только её создатель");

  const [count] = await Goal.update(
    { tags: sequelize.fn("array_append", sequelize.col("tags"), tag) },
    {
      where: {
        id: goal.id,
        [Op.not]: { tags: { [Op.contains]: [tag] } },
        [Op.and]: sequelize.where(
          sequelize.fn("cardinality", sequelize.col("tags")),
          Op.lt,
          MAX_TAGS,
        ),
      },
    },
  );
  if (count === 0) {
    await goal.reload();
    if (!goal.tags.includes(tag)) {
      throw new HttpError(400, `У цели не больше ${MAX_TAGS} тегов`);
    }
  }
  res.status(200).json(await publish(req, goal.id, "goal-updated"));
}

async function removeTag(req, res) {
  const tag = normalizeTag(req.params.tag);
  const goal = await memberGoal(req);
  requireOwner(goal, req, "Изменить цель может только её создатель");

  const [count] = await Goal.update(
    { tags: sequelize.fn("array_remove", sequelize.col("tags"), tag) },
    { where: { id: goal.id, tags: { [Op.contains]: [tag] } } },
  );
  if (count === 0) {
    throw new HttpError(404, "Тег не найден");
  }
  res.status(200).json(await publish(req, goal.id, "goal-updated"));
}

async function addItem(req, res) {
  const goal = await memberGoal(req);
  await GoalItem.create({
    ...req.body,
    goalId: goal.id,
    addedById: req.user.id,
  });
  res.status(201).json(await publish(req, goal.id, "item-added"));
}

async function updateItem(req, res) {
  const goal = await memberGoal(req);
  const item = await findItem(goal, req);
  requireItemAuthor(
    goal,
    item,
    req,
    "Изменить статью может только тот, кто её добавил, или создатель цели",
  );
  await item.update(req.body);
  res.status(200).json(await publish(req, goal.id, "item-updated"));
}

async function removeItem(req, res) {
  const goal = await memberGoal(req);
  const item = await findItem(goal, req);
  requireItemAuthor(
    goal,
    item,
    req,
    "Удалить статью может только тот, кто её добавил, или создатель цели",
  );
  await item.destroy();
  res.status(200).json(await publish(req, goal.id, "item-removed"));
}

async function buyItem(req, res) {
  const goal = await memberGoal(req);
  const item = await findItem(goal, req);
  await withEvent(req, goal, async (transaction) => {
    const [count] = await GoalItem.update(
      { boughtById: req.user.id, boughtAmount: req.body.amount, boughtAt: new Date() },
      { where: { id: item.id, boughtById: null }, transaction },
    );
    if (count === 0) {
      throw new HttpError(409, "Статья уже куплена");
    }
    return purchaseEventText(item.title, req.body.amount);
  });
  res.status(200).json(await publish(req, goal.id, "item-bought"));
}

async function unbuyItem(req, res) {
  const goal = await memberGoal(req);
  const item = await findItem(goal, req);
  if (item.boughtAmount === null) {
    throw new HttpError(409, "Статья ещё не куплена");
  }
  if (item.boughtById !== req.user.id) {
    throw new HttpError(403, "Снять отметку может только тот, кто купил");
  }
  await GoalItem.update(
    { boughtById: null, boughtAmount: null, boughtAt: null },
    { where: { id: item.id, boughtById: req.user.id } },
  );
  res.status(200).json(await publish(req, goal.id, "item-unbought"));
}

async function messages(req, res) {
  const goal = await memberGoal(req);
  const { before, limit } = req.validatedQuery;

  const where = { goalId: goal.id };
  if (before !== undefined) {
    where.id = { [Op.lt]: before };
  }
  const rows = await GoalMessage.findAll({
    where,
    include: { association: "user", attributes: ["email"] },
    order: [["id", "DESC"]],
    limit: limit + 1,
  });

  res.status(200).json({
    messages: rows
      .slice(0, limit)
      .reverse()
      .map((m) => messageView(m, m.user.email)),
    hasMore: rows.length > limit,
  });
}

module.exports = {
  getAll,
  stats,
  getOne,
  create,
  update,
  remove,
  join,
  leave,
  addContribution,
  updateContribution,
  removeContribution,
  addTag,
  removeTag,
  addItem,
  updateItem,
  removeItem,
  buyItem,
  unbuyItem,
  messages,
};
