"use strict";
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        "TeamMembers",
        {
          id: {
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
            type: Sequelize.INTEGER,
          },
          teamId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: { model: "Teams", key: "id" },
            onDelete: "CASCADE",
          },
          userId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: { model: "Users", key: "id" },
            onDelete: "CASCADE",
          },
          createdAt: {
            allowNull: false,
            type: Sequelize.DATE,
          },
          updatedAt: {
            allowNull: false,
            type: Sequelize.DATE,
          },
        },
        { transaction },
      );
      await queryInterface.addIndex("TeamMembers", ["teamId", "userId"], {
        unique: true,
        transaction,
      });
      await queryInterface.addIndex("TeamMembers", ["userId"], { transaction });
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable("TeamMembers");
  },
};
