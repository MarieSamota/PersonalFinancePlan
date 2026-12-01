"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Budgets", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      category: {
        allowNull: false,
        type: Sequelize.STRING(50),
      },
      limitAmount: {
        allowNull: false,
        type: Sequelize.DECIMAL(17, 2),
      },
      month: {
        allowNull: false,
        type: Sequelize.STRING(7),
      },
      version: {
        allowNull: false,
        defaultValue: 1,
        type: Sequelize.INTEGER,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });

    await queryInterface.addIndex(
      "Budgets",
      [Sequelize.fn("lower", Sequelize.col("category")), "month"],
      { unique: true, name: "budgets_category_month_unique" },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("Budgets");
  },
};
