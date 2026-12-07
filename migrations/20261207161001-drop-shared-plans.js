"use strict";

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const table of [
        "PlanMessages",
        "PlanItems",
        "PlanMembers",
        "SharedPlans",
      ]) {
        await queryInterface.dropTable(table, { transaction });
      }
    });
  },

  async down() {
    throw new Error(
      "Таблицы «Купийки» удалены вместе с данными, вернуть их этой миграцией нельзя",
    );
  },
};
