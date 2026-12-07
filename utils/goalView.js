const db = require("../models/index");
const { isOnline } = require("../socket/rooms");
const { round } = require("./money");

const { Goal } = db;

const person = { attributes: ["id", "email"] };

function findGoalDetail(id) {
  return Goal.findByPk(id, {
    include: [
      {
        association: "members",
        separate: true,
        order: [["id", "ASC"]],
        include: { association: "user", ...person },
      },
      {
        association: "contributions",
        separate: true,
        order: [["id", "ASC"]],
        include: { association: "author", ...person },
      },
      {
        association: "items",
        separate: true,
        order: [["id", "ASC"]],
        include: { association: "boughtBy", ...person },
      },
    ],
  });
}

function roleOf(goal, userId) {
  return goal.userId === userId ? "owner" : "member";
}

function contributorsOf(goal) {
  const rows = new Map();
  const row = (user) => {
    if (!rows.has(user.id)) {
      rows.set(user.id, {
        userId: user.id,
        email: user.email,
        money: 0,
        purchases: 0,
        total: 0,
        contributionsCount: 0,
      });
    }
    return rows.get(user.id);
  };

  goal.members.forEach((member) => row(member.user));
  goal.contributions.forEach((contribution) => {
    const entry = row(contribution.author);
    entry.money += contribution.amount;
    entry.contributionsCount += 1;
  });
  goal.items
    .filter((item) => item.boughtBy)
    .forEach((item) => {
      row(item.boughtBy).purchases += item.boughtAmount;
    });

  return [...rows.values()]
    .map((entry) => ({
      ...entry,
      money: round(entry.money),
      purchases: round(entry.purchases),
      total: round(entry.money + entry.purchases),
    }))
    .sort((a, b) => b.total - a.total);
}

function goalDetail(goal, io) {
  return {
    ...goal.toJSON(),
    members: goal.members.map((member) => ({
      id: member.user.id,
      email: member.user.email,
      role: roleOf(goal, member.userId),
      online: isOnline(io, member.userId),
    })),
    contributors: contributorsOf(goal),
  };
}

function messageView(message, email) {
  return {
    id: message.id,
    goalId: message.goalId,
    userId: message.userId,
    email,
    type: message.type,
    text: message.text,
    createdAt: message.createdAt,
  };
}

module.exports = { findGoalDetail, goalDetail, roleOf, messageView };
