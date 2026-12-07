"use strict";

const { Op } = require("sequelize");
const { firstVerifiedUser } = require("../utils/demoUser");

const DEMO_TRANSACTIONS = [
  {
    amount: 250,
    type: "income",
    category: "Поступления",
    date: "2026-09-01",
    description: "Стипендия",
    isRecurring: true,
  },
  {
    amount: 20,
    type: "expense",
    category: "Продукты",
    date: "2026-09-02",
    description: "Алми",
    isRecurring: false,
  },
  {
    amount: 51,
    type: "expense",
    category: "Транспорт",
    date: "2026-09-02",
    description: "Проездной билет",
    isRecurring: true,
  },
];

function demoRows(userId) {
  return {
    userId,
    [Op.or]: DEMO_TRANSACTIONS.map(
      ({ amount, type, category, date, description }) => ({
        amount,
        type,
        category,
        date,
        description,
      }),
    ),
  };
}

module.exports = {
  async up(queryInterface) {
    const user = await firstVerifiedUser(queryInterface);
    if (!user) {
      return;
    }

    const existing = await queryInterface.rawSelect(
      "Transactions",
      { where: demoRows(user.id) },
      "id",
    );
    if (existing) {
      return;
    }

    const now = new Date();
    await queryInterface.bulkInsert(
      "Transactions",
      DEMO_TRANSACTIONS.map((row) => ({
        ...row,
        userId: user.id,
        createdAt: now,
        updatedAt: now,
      })),
    );
  },

  async down(queryInterface) {
    const user = await firstVerifiedUser(queryInterface);
    if (user) {
      await queryInterface.bulkDelete("Transactions", demoRows(user.id));
    }
  },
};
