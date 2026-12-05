const { Op } = require("sequelize");
const db = require("../models/index");
const HttpError = require("../utils/httpError");
const {
  updateWithVersion,
  CONFLICT_MESSAGE,
} = require("../utils/updateWithVersion");
const removeWithVersion = require("../utils/removeWithVersion");
const { escapeLike, buildOrder } = require("../utils/query");
const {
  visibleWhere,
  findVisible,
  checkEdit,
  findEditable,
  ownerFor,
} = require("../utils/access");

const { Goal } = db;

const NOT_FOUND = "Цель не найдена";
const TOP_UP_ONLY = "Общую цель можно только пополнять";
const SAVED_TOO_BIG =
  "Накоплено (savedAmount) не может быть больше цели (targetAmount)";

async function getAll(req, res) {
  const { search, sort, order } = req.validatedQuery;

  const where = visibleWhere(req.user);
  if (search !== undefined) {
    where.title = { [Op.iLike]: `%${escapeLike(search)}%` };
  }

  const goals = await Goal.findAll({ where, order: buildOrder(sort, order) });
  res.status(200).json(goals);
}

async function getOne(req, res) {
  const goal = await findVisible(Goal, req.user, req.recordId, NOT_FOUND);
  res.status(200).json(goal);
}

function onlySaved(body) {
  return (
    body.savedAmount !== undefined &&
    Object.keys(body).every((key) => key === "savedAmount" || key === "version")
  );
}

async function create(req, res) {
  const created = await Goal.create(ownerFor(req.user, req.body));
  res.status(201).location(`${req.baseUrl}/${created.id}`).json(created);
}

async function replace(req, res) {
  await findEditable(Goal, req.user, req.recordId, NOT_FOUND);
  const updated = await updateWithVersion(
    Goal,
    req.recordId,
    req.body,
    NOT_FOUND,
  );
  res.status(200).json(updated);
}

async function patch(req, res) {
  const goal = await findVisible(Goal, req.user, req.recordId, NOT_FOUND);
  const memberOnShared = goal.ownerId === null && !req.user.isMain;
  if (memberOnShared) {
    if (!onlySaved(req.body)) {
      throw new HttpError(403, TOP_UP_ONLY);
    }
  } else {
    checkEdit(req.user, goal);
  }
  if (goal.version !== req.body.version) {
    throw new HttpError(409, CONFLICT_MESSAGE);
  }
  if (memberOnShared && req.body.savedAmount <= goal.savedAmount) {
    throw new HttpError(403, TOP_UP_ONLY);
  }

  const targetAmount = req.body.targetAmount ?? goal.targetAmount;
  const savedAmount = req.body.savedAmount ?? goal.savedAmount;
  if (savedAmount > targetAmount) {
    throw new HttpError(400, "Ошибка валидации", [{ message: SAVED_TOO_BIG }]);
  }

  const updated = await updateWithVersion(
    Goal,
    req.recordId,
    req.body,
    NOT_FOUND,
  );
  res.status(200).json(updated);
}

async function remove(req, res) {
  await findEditable(Goal, req.user, req.recordId, NOT_FOUND);
  await removeWithVersion(
    Goal,
    "goals",
    req.recordId,
    req.validatedQuery.version,
    NOT_FOUND,
  );
  res.status(204).end();
}

module.exports = { getAll, getOne, create, replace, patch, remove };
