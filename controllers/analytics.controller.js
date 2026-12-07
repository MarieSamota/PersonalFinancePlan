const { Op } = require("sequelize");
const db = require("../models/index");
const { monthDates, monthIndex, monthKey } = require("../utils/months");
const { round } = require("../utils/money");

const { Transaction, sequelize } = db;

async function summary(req, res) {
  const { from, to } = req.validatedQuery;
  const { start, end } = monthDates(from, to);
  const where = {
    userId: req.user.id,
    date: { [Op.gte]: start, [Op.lt]: end },
  };

  const [monthRows, categoryRows] = await Promise.all([
    Transaction.findAll({
      attributes: [
        [sequelize.fn("to_char", sequelize.col("date"), "YYYY-MM"), "month"],
        "type",
        [sequelize.fn("SUM", sequelize.col("amount")), "total"],
        [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      ],
      where,
      group: ["month", "type"],
      raw: true,
    }),
    Transaction.findAll({
      attributes: [
        [sequelize.literal('(array_agg("category" ORDER BY "id"))[1]'), "category"],
        [sequelize.fn("SUM", sequelize.col("amount")), "total"],
      ],
      where: { ...where, type: "expense" },
      group: [sequelize.fn("lower", sequelize.col("category"))],
      order: [
        [sequelize.literal('"total"'), "DESC"],
        [sequelize.literal('"category"'), "ASC"],
      ],
      raw: true,
    }),
  ]);

  const months = [];
  for (let i = monthIndex(from); i <= monthIndex(to); i++) {
    months.push({ month: monthKey(i), income: 0, expense: 0, count: 0 });
  }
  const byMonth = new Map(months.map((m) => [m.month, m]));
  for (const row of monthRows) {
    const month = byMonth.get(row.month);
    month[row.type] = Number(row.total);
    month.count += Number(row.count);
  }

  const income = round(months.reduce((sum, m) => sum + m.income, 0));
  const expense = round(months.reduce((sum, m) => sum + m.expense, 0));
  res.status(200).json({
    from,
    to,
    months,
    categories: categoryRows.map((row) => ({
      category: row.category,
      amount: Number(row.total),
    })),
    income,
    expense,
    balance: round(income - expense),
    activeMonths: months.filter((m) => m.count > 0).length,
  });
}

module.exports = { summary };
