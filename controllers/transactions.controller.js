const { Op } = require("sequelize");
const db = require("../models/index");
const { today } = require("../utils/dates");
const { escapeLike } = require("../utils/escapeLike");

const { Transaction } = db;

function buildTransactionData(body) {
  return {
    amount: body.amount,
    type: body.type,
    category: body.category,
    date: body.date ?? today(),
    description: body.description ?? "",
    isRecurring: body.isRecurring ?? false,
  };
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
  const transaction = await Transaction.findOne({
    where: { id: Number(req.params.id), userId: req.user.id },
  });
  if (!transaction) {
    return res.status(404).json({ error: "Транзакция не найдена" });
  }

  res.status(200).json(transaction);
}

async function create(req, res) {
  const created = await Transaction.create({
    ...buildTransactionData(req.body),
    userId: req.user.id,
  });
  res.status(201).json(created);
}

async function update(req, res) {
  const [, updated] = await Transaction.update(buildTransactionData(req.body), {
    where: { id: Number(req.params.id), userId: req.user.id },
    returning: true,
  });

  if (updated.length === 0) {
    return res.status(404).json({ error: "Транзакция не найдена" });
  }

  res.status(200).json(updated[0]);
}

async function remove(req, res) {
  const deletedCount = await Transaction.destroy({
    where: { id: Number(req.params.id), userId: req.user.id },
  });
  if (deletedCount === 0) {
    return res.status(404).json({ error: "Транзакция не найдена" });
  }

  res.status(204).end();
}

module.exports = { getAll, getOne, create, update, remove };
