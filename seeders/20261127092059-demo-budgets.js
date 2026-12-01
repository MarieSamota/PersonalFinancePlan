"use strict";

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert("Budgets", [
      {
        category: "Продукты",
        limitAmount: 300,
        month: "2026-11",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        category: "Транспорт",
        limitAmount: 60,
        month: "2026-11",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        category: "Продукты",
        limitAmount: 320,
        month: "2026-12",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("Budgets", null, {});
  },
};
