const { Op } = require("sequelize");
const db = require("../models/index");
const { escapeLike } = require("./escapeLike");
const { budgetPeriod, currentMonth, monthDates } = require("./months");
const { round } = require("./money");

const { Budget, Transaction, sequelize } = db;

function spentByMember(budget, period) {
  const { start, end } = monthDates(period.from, period.to);
  const where = {
    type: "expense",
    category: { [Op.iLike]: escapeLike(budget.category) },
    date: { [Op.gte]: start, [Op.lt]: end },
  };
  if (budget.teamId) {
    where.teamId = budget.teamId;
  } else {
    where.userId = budget.userId;
    where.teamId = null;
  }
  return Transaction.findAll({
    attributes: [
      "userId",
      [sequelize.fn("SUM", sequelize.col("amount")), "spent"],
    ],
    include: { association: "user", attributes: ["email"] },
    where,
    group: ["Transaction.userId", "user.id"],
    order: [[sequelize.literal('"spent"'), "DESC"]],
    raw: true,
  });
}

async function budgetDto(budget, month = currentMonth()) {
  const { status, from, to } = budgetPeriod(budget, month);
  const rows = await spentByMember(budget, { from, to });
  const spent = round(rows.reduce((sum, row) => sum + Number(row.spent), 0));
  const dto = {
    id: budget.id,
    userId: budget.userId,
    teamId: budget.teamId,
    category: budget.category,
    limitAmount: budget.limitAmount,
    startMonth: budget.startMonth,
    periodMonths: budget.periodMonths,
    isRecurring: budget.isRecurring,
    version: budget.version,
    status,
    period: { from, to },
    spent,
    remaining: round(budget.limitAmount - spent),
    over: spent > budget.limitAmount,
  };
  if (budget.teamId) {
    dto.byMember = rows.map((row) => ({
      userId: row.userId,
      email: row["user.email"],
      spent: Number(row.spent),
    }));
  }
  return dto;
}

async function budgetOverview(owner) {
  const month = currentMonth();
  const budgets = await Budget.findAll({ where: owner, order: [["id", "ASC"]] });
  const items = await Promise.all(budgets.map((b) => budgetDto(b, month)));
  const active = items.filter((item) => item.status === "active");
  const limit = round(active.reduce((sum, item) => sum + item.limitAmount, 0));
  const spent = round(active.reduce((sum, item) => sum + item.spent, 0));
  return {
    teamId: owner.teamId ?? null,
    month,
    budgets: items,
    totals: { limit, spent, remaining: round(limit - spent) },
  };
}

module.exports = { budgetDto, budgetOverview };
