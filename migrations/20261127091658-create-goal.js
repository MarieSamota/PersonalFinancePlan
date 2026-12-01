"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Goals", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      title: {
        allowNull: false,
        type: Sequelize.STRING(50),
      },
      targetAmount: {
        allowNull: false,
        type: Sequelize.DECIMAL(17, 2),
      },
      savedAmount: {
        allowNull: false,
        defaultValue: 0,
        type: Sequelize.DECIMAL(17, 2),
      },
      deadline: {
        allowNull: true,
        type: Sequelize.DATEONLY,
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
  },

  async down(queryInterface) {
    await queryInterface.dropTable("Goals");
  },
};
