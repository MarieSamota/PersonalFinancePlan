"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("PendingVersions", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      resource: {
        allowNull: false,
        type: Sequelize.STRING(20),
      },
      recordId: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      authorId: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      baseVersion: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      data: {
        allowNull: false,
        type: Sequelize.JSONB,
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
    await queryInterface.addConstraint("PendingVersions", {
      fields: ["resource"],
      type: "check",
      where: { resource: ["transactions", "budgets", "goals"] },
      name: "pending_versions_resource_valid",
    });
    await queryInterface.addIndex("PendingVersions", ["resource", "recordId"], {
      name: "pending_versions_record",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("PendingVersions");
  },
};
