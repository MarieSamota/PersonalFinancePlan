"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const { Op } = Sequelize;

    await queryInterface.changeColumn("Transactions", "amount", {
      allowNull: false,
      type: Sequelize.DECIMAL(17, 2),
    });
    await queryInterface.changeColumn("Transactions", "type", {
      allowNull: false,
      type: Sequelize.STRING(7),
    });
    await queryInterface.changeColumn("Transactions", "category", {
      allowNull: false,
      type: Sequelize.STRING(50),
    });
    await queryInterface.changeColumn("Transactions", "date", {
      allowNull: false,
      type: Sequelize.DATEONLY,
    });
    await queryInterface.changeColumn("Transactions", "description", {
      allowNull: false,
      defaultValue: "",
      type: Sequelize.STRING(50),
    });
    await queryInterface.changeColumn("Transactions", "isRecurring", {
      allowNull: false,
      defaultValue: false,
      type: Sequelize.BOOLEAN,
    });
    await queryInterface.addConstraint("Transactions", {
      fields: ["amount"],
      type: "check",
      where: { amount: { [Op.gt]: 0 } },
      name: "transactions_amount_positive",
    });
    await queryInterface.addConstraint("Transactions", {
      fields: ["type"],
      type: "check",
      where: { type: ["income", "expense"] },
      name: "transactions_type_valid",
    });

    await queryInterface.addColumn("Budgets", "ownerId", {
      type: Sequelize.INTEGER,
    });
    await queryInterface.addConstraint("Budgets", {
      fields: ["limitAmount"],
      type: "check",
      where: { limitAmount: { [Op.gt]: 0 } },
      name: "budgets_limit_positive",
    });
    await queryInterface.removeIndex(
      "Budgets",
      "budgets_category_month_unique",
    );
    await queryInterface.addIndex(
      "Budgets",
      [
        Sequelize.fn("lower", Sequelize.col("category")),
        "month",
        Sequelize.fn("coalesce", Sequelize.col("ownerId"), 0),
      ],
      { unique: true, name: "budgets_category_month_owner_unique" },
    );

    await queryInterface.addColumn("Goals", "ownerId", {
      type: Sequelize.INTEGER,
    });
    await queryInterface.addConstraint("Goals", {
      fields: ["targetAmount"],
      type: "check",
      where: { targetAmount: { [Op.gt]: 0 } },
      name: "goals_target_positive",
    });
    await queryInterface.addConstraint("Goals", {
      fields: ["savedAmount"],
      type: "check",
      where: {
        savedAmount: { [Op.gte]: 0, [Op.lte]: Sequelize.col("targetAmount") },
      },
      name: "goals_saved_range",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeConstraint("Goals", "goals_saved_range");
    await queryInterface.removeConstraint("Goals", "goals_target_positive");
    await queryInterface.removeColumn("Goals", "ownerId");

    await queryInterface.removeIndex(
      "Budgets",
      "budgets_category_month_owner_unique",
    );
    await queryInterface.removeColumn("Budgets", "ownerId");
    await queryInterface.addIndex(
      "Budgets",
      [Sequelize.fn("lower", Sequelize.col("category")), "month"],
      { unique: true, name: "budgets_category_month_unique" },
    );
    await queryInterface.removeConstraint("Budgets", "budgets_limit_positive");

    await queryInterface.removeConstraint(
      "Transactions",
      "transactions_type_valid",
    );
    await queryInterface.removeConstraint(
      "Transactions",
      "transactions_amount_positive",
    );
    await queryInterface.changeColumn("Transactions", "amount", {
      allowNull: true,
      type: Sequelize.DECIMAL,
    });
    await queryInterface.changeColumn("Transactions", "type", {
      allowNull: true,
      type: Sequelize.STRING,
    });
    await queryInterface.changeColumn("Transactions", "category", {
      allowNull: true,
      type: Sequelize.STRING,
    });
    await queryInterface.changeColumn("Transactions", "date", {
      allowNull: true,
      type: Sequelize.DATEONLY,
    });
    await queryInterface.changeColumn("Transactions", "description", {
      allowNull: true,
      type: Sequelize.STRING,
    });
    await queryInterface.changeColumn("Transactions", "isRecurring", {
      allowNull: true,
      defaultValue: false,
      type: Sequelize.BOOLEAN,
    });
  },
};
