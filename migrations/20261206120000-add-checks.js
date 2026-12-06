"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const { Op } = Sequelize;
    const notBlank = (column) =>
      Sequelize.where(Sequelize.fn("btrim", Sequelize.col(column)), {
        [Op.ne]: "",
      });

    await queryInterface.sequelize.transaction(async (transaction) => {
      const change = (table, column, definition) =>
        queryInterface.changeColumn(table, column, definition, { transaction });
      const check = (table, column, name, where) =>
        queryInterface.addConstraint(table, {
          fields: [column],
          type: "check",
          name,
          where,
          transaction,
        });

      await change("Transactions", "amount", {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      });
      await change("Transactions", "type", {
        type: Sequelize.STRING(10),
        allowNull: false,
      });
      await change("Transactions", "category", {
        type: Sequelize.STRING(50),
        allowNull: false,
      });
      await change("Transactions", "date", {
        type: Sequelize.DATEONLY,
        allowNull: false,
      });
      await change("Transactions", "description", {
        type: Sequelize.STRING(200),
        allowNull: false,
        defaultValue: "",
      });
      await change("Transactions", "isRecurring", {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      });

      await check("Transactions", "amount", "transactions_amount_positive", {
        amount: { [Op.gt]: 0 },
      });
      await check("Transactions", "type", "transactions_type_valid", {
        type: ["income", "expense"],
      });
      await check(
        "Transactions",
        "category",
        "transactions_category_not_blank",
        notBlank("category"),
      );

      await check("Goals", "targetAmount", "goals_target_amount_min", {
        targetAmount: { [Op.gte]: 1 },
      });
      await check("Goals", "title", "goals_title_not_blank", notBlank("title"));

      await check(
        "GoalContributions",
        "amount",
        "goal_contributions_amount_positive",
        {
          amount: { [Op.gt]: 0 },
        },
      );

      await check("PlanItems", "amount", "plan_items_amount_positive", {
        amount: { [Op.gt]: 0 },
      });
      await check(
        "PlanItems",
        "title",
        "plan_items_title_not_blank",
        notBlank("title"),
      );

      await check(
        "SharedPlans",
        "title",
        "shared_plans_title_not_blank",
        notBlank("title"),
      );
      await check(
        "SharedPlans",
        "inviteCode",
        "shared_plans_invite_code_format",
        {
          inviteCode: { [Op.regexp]: "^[A-Z0-9]{6}$" },
        },
      );

      await check("PlanMessages", "type", "plan_messages_type_valid", {
        type: ["message", "event"],
      });
      await check(
        "PlanMessages",
        "text",
        "plan_messages_text_not_blank",
        notBlank("text"),
      );

      await check(
        "Users",
        "email",
        "users_email_lowercase",
        Sequelize.where(Sequelize.col("email"), {
          [Op.eq]: Sequelize.fn("lower", Sequelize.col("email")),
        }),
      );
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const constraints = [
        ["Users", "users_email_lowercase"],
        ["PlanMessages", "plan_messages_text_not_blank"],
        ["PlanMessages", "plan_messages_type_valid"],
        ["SharedPlans", "shared_plans_invite_code_format"],
        ["SharedPlans", "shared_plans_title_not_blank"],
        ["PlanItems", "plan_items_title_not_blank"],
        ["PlanItems", "plan_items_amount_positive"],
        ["GoalContributions", "goal_contributions_amount_positive"],
        ["Goals", "goals_title_not_blank"],
        ["Goals", "goals_target_amount_min"],
        ["Transactions", "transactions_category_not_blank"],
        ["Transactions", "transactions_type_valid"],
        ["Transactions", "transactions_amount_positive"],
      ];
      for (const [table, name] of constraints) {
        await queryInterface.removeConstraint(table, name, { transaction });
      }

      const change = (column, definition) =>
        queryInterface.changeColumn("Transactions", column, definition, {
          transaction,
        });
      await change("amount", { type: Sequelize.DECIMAL, allowNull: true });
      await change("type", { type: Sequelize.STRING, allowNull: true });
      await change("category", { type: Sequelize.STRING, allowNull: true });
      await change("date", { type: Sequelize.DATEONLY, allowNull: true });
      await change("description", { type: Sequelize.STRING, allowNull: true });
      await queryInterface.sequelize.query(
        'ALTER TABLE "Transactions" ALTER COLUMN "description" DROP DEFAULT',
        { transaction },
      );
      await change("isRecurring", {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        defaultValue: false,
      });
    });
  },
};
