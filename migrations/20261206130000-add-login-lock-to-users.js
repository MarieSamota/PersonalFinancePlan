"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn(
        "Users",
        "failedLoginAttempts",
        { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
        { transaction },
      );
      await queryInterface.addColumn(
        "Users",
        "lockedUntil",
        { type: Sequelize.DATE, allowNull: true },
        { transaction },
      );
      await queryInterface.addConstraint("Users", {
        fields: ["failedLoginAttempts"],
        type: "check",
        name: "users_failed_login_attempts_range",
        where: { failedLoginAttempts: { [Sequelize.Op.between]: [0, 5] } },
        transaction,
      });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeConstraint(
        "Users",
        "users_failed_login_attempts_range",
        { transaction },
      );
      await queryInterface.removeColumn("Users", "lockedUntil", { transaction });
      await queryInterface.removeColumn("Users", "failedLoginAttempts", {
        transaction,
      });
    });
  },
};
