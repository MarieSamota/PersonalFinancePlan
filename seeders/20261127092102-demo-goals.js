"use strict";

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert("Goals", [
      {
        title: "Ноутбук",
        targetAmount: 2500,
        savedAmount: 800,
        deadline: "2027-06-01",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        title: "Подушка безопасности",
        targetAmount: 3000,
        savedAmount: 1200,
        deadline: "2027-12-31",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        title: "Отпуск",
        targetAmount: 1500,
        savedAmount: 0,
        deadline: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("Goals", null, {});
  },
};
