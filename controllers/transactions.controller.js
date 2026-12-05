const { Op } = require("sequelize");
const db = require("../models/index");
const HttpError = require("../utils/httpError");
const { updateWithVersion } = require("../utils/updateWithVersion");
const removeWithVersion = require("../utils/removeWithVersion");
const { escapeLike, buildOrder } = require("../utils/query");

const { Transaction } = db;

const NOT_FOUND = "Транзакция не найдена";

async function getAll(req, res) {
  const { type, category, search, sort, order } = req.validatedQuery;

  const where = {};
  if (type !== undefined) {
    where.type = type;
  }
  if (category !== undefined) {
    where.category = { [Op.iLike]: escapeLike(category) };
  }
  if (search !== undefined) {
    const pattern = `%${escapeLike(search)}%`;
    where[Op.or] = [
      { category: { [Op.iLike]: pattern } },
      { description: { [Op.iLike]: pattern } },
    ];
  }

  const transactions = await Transaction.findAll({
    where,
    order: buildOrder(sort, order),
  });
  res.status(200).json(transactions);
}

async function getOne(req, res) {
  const transaction = await Transaction.findByPk(req.recordId);
  if (!transaction) {
    throw new HttpError(404, NOT_FOUND);
  }
  res.status(200).json(transaction);
}

async function create(req, res) {
  const created = await Transaction.create(req.body);
  res.status(201).location(`${req.baseUrl}/${created.id}`).json(created);
}

async function replace(req, res) {
  const updated = await updateWithVersion(
    Transaction,
    req.recordId,
    req.body,
    NOT_FOUND,
  );
  res.status(200).json(updated);
}

async function patch(req, res) {
  const updated = await updateWithVersion(
    Transaction,
    req.recordId,
    req.body,
    NOT_FOUND,
  );
  res.status(200).json(updated);
}

async function remove(req, res) {
  await removeWithVersion(
    Transaction,
    "transactions",
    req.recordId,
    req.validatedQuery.version,
    NOT_FOUND,
  );
  res.status(204).end();
}

module.exports = { getAll, getOne, create, replace, patch, remove };
