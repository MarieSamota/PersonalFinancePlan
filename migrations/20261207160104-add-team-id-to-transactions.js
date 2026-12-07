"use strict";
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn(
        "Transactions",
        "teamId",
        {
          type: Sequelize.INTEGER,
          references: { model: "Teams", key: "id" },
          onDelete: "SET NULL",
        },
        { transaction },
      );
      await queryInterface.addIndex("Transactions", ["teamId", "date"], {
        transaction,
      });
    });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn("Transactions", "teamId");
  },
};
