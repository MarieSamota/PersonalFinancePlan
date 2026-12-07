"use strict";
module.exports = {
  async up(queryInterface, Sequelize) {
    const { Op } = Sequelize;
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        "Budgets",
        {
          id: {
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
            type: Sequelize.INTEGER,
          },
          userId: {
            type: Sequelize.INTEGER,
            references: { model: "Users", key: "id" },
            onDelete: "CASCADE",
          },
          teamId: {
            type: Sequelize.INTEGER,
            references: { model: "Teams", key: "id" },
            onDelete: "CASCADE",
          },
          category: {
            type: Sequelize.STRING(50),
            allowNull: false,
          },
          limitAmount: {
            type: Sequelize.DECIMAL(12, 2),
            allowNull: false,
          },
          startMonth: {
            type: Sequelize.STRING(7),
            allowNull: false,
          },
          periodMonths: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 1,
          },
          isRecurring: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true,
          },
          version: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 1,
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
      await queryInterface.addIndex("Budgets", ["userId"], { transaction });
      await queryInterface.addIndex("Budgets", ["teamId"], { transaction });

      const check = (column, name, where) =>
        queryInterface.addConstraint("Budgets", {
          fields: [column],
          type: "check",
          name,
          where,
          transaction,
        });
      await check(
        "userId",
        "budgets_one_owner",
        Sequelize.literal('("userId" IS NULL) <> ("teamId" IS NULL)'),
      );
      await check("limitAmount", "budgets_limit_amount_positive", {
        limitAmount: { [Op.gt]: 0 },
      });
      await check("periodMonths", "budgets_period_months_range", {
        periodMonths: { [Op.between]: [1, 12] },
      });
      await check("startMonth", "budgets_start_month_format", {
        startMonth: { [Op.regexp]: "^[1-9][0-9]{3}-(0[1-9]|1[0-2])$" },
      });
      await check(
        "category",
        "budgets_category_not_blank",
        Sequelize.where(Sequelize.fn("btrim", Sequelize.col("category")), {
          [Op.ne]: "",
        }),
      );
      await check("version", "budgets_version_positive", {
        version: { [Op.gte]: 1 },
      });
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable("Budgets");
  },
};
