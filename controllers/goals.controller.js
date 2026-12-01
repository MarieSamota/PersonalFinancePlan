const { Op } = require("sequelize");
const db = require("../models/index");
const HttpError = require("../utils/httpError");
const {
  updateWithVersion,
  CONFLICT_MESSAGE,
} = require("../utils/updateWithVersion");
const { escapeLike, buildOrder } = require("../utils/query");

const { Goal } = db;

const NOT_FOUND = "Цель не найдена";
const SAVED_TOO_BIG =
  "Накоплено (savedAmount) не может быть больше цели (targetAmount)";

async function getAll(req, res) {
  const { search, sort, order } = req.validatedQuery;

  const where = {};
  if (search !== undefined) {
    where.title = { [Op.iLike]: `%${escapeLike(search)}%` };
  }

  const goals = await Goal.findAll({ where, order: buildOrder(sort, order) });
  res.status(200).json(goals);
}

async function getOne(req, res) {
  const goal = await Goal.findByPk(req.recordId);
  if (!goal) {
    throw new HttpError(404, NOT_FOUND);
  }
  res.status(200).json(goal);
}

async function create(req, res) {
  const created = await Goal.create(req.body);
  res.status(201).location(`${req.baseUrl}/${created.id}`).json(created);
}

async function replace(req, res) {
  const updated = await updateWithVersion(
    Goal,
    req.recordId,
    req.body,
    NOT_FOUND,
  );
  res.status(200).json(updated);
}

async function patch(req, res) {
  const goal = await Goal.findByPk(req.recordId);
  if (!goal) {
    throw new HttpError(404, NOT_FOUND);
  }
  if (goal.version !== req.body.version) {
    throw new HttpError(409, CONFLICT_MESSAGE);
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
  const deletedCount = await Goal.destroy({ where: { id: req.recordId } });
  if (deletedCount === 0) {
    throw new HttpError(404, NOT_FOUND);
  }
  res.status(204).end();
}

module.exports = { getAll, getOne, create, replace, patch, remove };
