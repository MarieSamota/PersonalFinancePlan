const { Op, UniqueConstraintError } = require("sequelize");
const db = require("../models/index");
const HttpError = require("../utils/httpError");
const { updateWithVersion } = require("../utils/updateWithVersion");
const removeWithVersion = require("../utils/removeWithVersion");
const { escapeLike, buildOrder } = require("../utils/query");
const {
  visibleWhere,
  findVisible,
  findEditable,
  ownerFor,
} = require("../utils/access");

const { Budget } = db;

const NOT_FOUND = "Бюджет не найден";
const DUPLICATE = "Бюджет на эту категорию в этом месяце уже существует";

async function saveUnique(action) {
  try {
    return await action();
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      throw new HttpError(409, DUPLICATE);
    }
    throw err;
  }
}

async function getAll(req, res) {
  const { month, search, sort, order } = req.validatedQuery;

  const where = visibleWhere(req.user);
  if (month !== undefined) {
    where.month = month;
  }
  if (search !== undefined) {
    where.category = { [Op.iLike]: `%${escapeLike(search)}%` };
  }

  const budgets = await Budget.findAll({
    where,
    order: buildOrder(sort, order),
  });
  res.status(200).json(budgets);
}

async function getOne(req, res) {
  const budget = await findVisible(Budget, req.user, req.recordId, NOT_FOUND);
  res.status(200).json(budget);
}

async function create(req, res) {
  const data = ownerFor(req.user, req.body);
  const created = await saveUnique(() => Budget.create(data));
  res.status(201).location(`${req.baseUrl}/${created.id}`).json(created);
}

async function replace(req, res) {
  await findEditable(Budget, req.user, req.recordId, NOT_FOUND);
  const updated = await saveUnique(() =>
    updateWithVersion(Budget, req.recordId, req.body, NOT_FOUND),
  );
  res.status(200).json(updated);
}

async function patch(req, res) {
  await findEditable(Budget, req.user, req.recordId, NOT_FOUND);
  const updated = await saveUnique(() =>
    updateWithVersion(Budget, req.recordId, req.body, NOT_FOUND),
  );
  res.status(200).json(updated);
}

async function remove(req, res) {
  await findEditable(Budget, req.user, req.recordId, NOT_FOUND);
  await removeWithVersion(
    Budget,
    "budgets",
    req.recordId,
    req.validatedQuery.version,
    NOT_FOUND,
  );
  res.status(204).end();
}

module.exports = { getAll, getOne, create, replace, patch, remove };
