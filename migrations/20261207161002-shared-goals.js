"use strict";

const COLORS = ["fog", "sage", "moss", "sand", "stone", "rose", "lilac", "clay"];

module.exports = {
  async up(queryInterface, Sequelize) {
    const { Op } = Sequelize;
    const notBlank = (column) =>
      Sequelize.where(Sequelize.fn("btrim", Sequelize.col(column)), {
        [Op.ne]: "",
      });
    const id = {
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
      type: Sequelize.INTEGER,
    };
    const timestamps = {
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    };
    const reference = (model, allowNull = false) => ({
      type: Sequelize.INTEGER,
      allowNull,
      references: { model, key: "id" },
      onDelete: "CASCADE",
    });

    await queryInterface.sequelize.transaction(async (transaction) => {
      const options = { transaction };
      const check = (table, column, name, where) =>
        queryInterface.addConstraint(table, {
          fields: [column],
          type: "check",
          name,
          where,
          transaction,
        });

      await queryInterface.addColumn(
        "Goals",
        "kind",
        { type: Sequelize.STRING(10), allowNull: false, defaultValue: "save" },
        options,
      );
      await queryInterface.addColumn(
        "Goals",
        "inviteCode",
        { type: Sequelize.STRING(6) },
        options,
      );
      await queryInterface.addColumn(
        "Goals",
        "color",
        { type: Sequelize.STRING(10), allowNull: false, defaultValue: "fog" },
        options,
      );
      await queryInterface.sequelize.query(
        `UPDATE "Goals" SET "color" = (ARRAY[:colors]::varchar[])[(numbered.position - 1) % ${COLORS.length} + 1]
         FROM (SELECT "id", ROW_NUMBER() OVER (PARTITION BY "userId" ORDER BY "id") AS position FROM "Goals") AS numbered
         WHERE "Goals"."id" = numbered."id"`,
        { replacements: { colors: COLORS }, transaction },
      );
      await queryInterface.addConstraint("Goals", {
        fields: ["inviteCode"],
        type: "unique",
        name: "goals_invite_code_unique",
        transaction,
      });
      await check("Goals", "kind", "goals_kind_valid", {
        kind: ["save", "debt"],
      });
      await check("Goals", "color", "goals_color_valid", { color: COLORS });
      await check("Goals", "inviteCode", "goals_invite_code_format", {
        inviteCode: { [Op.regexp]: "^[A-Z0-9]{6}$" },
      });

      await queryInterface.createTable(
        "GoalMembers",
        {
          id,
          goalId: reference("Goals"),
          userId: reference("Users"),
          ...timestamps,
        },
        options,
      );
      await queryInterface.addIndex("GoalMembers", ["goalId", "userId"], {
        unique: true,
        transaction,
      });
      await queryInterface.addIndex("GoalMembers", ["userId"], options);
      await queryInterface.sequelize.query(
        `INSERT INTO "GoalMembers" ("goalId", "userId", "createdAt", "updatedAt")
         SELECT "id", "userId", "createdAt", "createdAt" FROM "Goals"`,
        options,
      );

      await queryInterface.addColumn(
        "GoalContributions",
        "userId",
        reference("Users", true),
        options,
      );
      await queryInterface.sequelize.query(
        `UPDATE "GoalContributions" SET "userId" = "Goals"."userId"
         FROM "Goals" WHERE "Goals"."id" = "GoalContributions"."goalId"`,
        options,
      );
      await queryInterface.changeColumn(
        "GoalContributions",
        "userId",
        { type: Sequelize.INTEGER, allowNull: false },
        options,
      );
      await queryInterface.addIndex("GoalContributions", ["userId"], options);

      await queryInterface.createTable(
        "GoalItems",
        {
          id,
          goalId: reference("Goals"),
          title: { type: Sequelize.STRING(100), allowNull: false },
          plannedAmount: { type: Sequelize.DECIMAL(12, 2) },
          addedById: reference("Users"),
          boughtById: reference("Users", true),
          boughtAmount: { type: Sequelize.DECIMAL(12, 2) },
          boughtAt: { type: Sequelize.DATE },
          ...timestamps,
        },
        options,
      );
      await queryInterface.addIndex("GoalItems", ["goalId"], options);
      await check("GoalItems", "title", "goal_items_title_not_blank", notBlank("title"));
      await check(
        "GoalItems",
        "plannedAmount",
        "goal_items_planned_amount_positive",
        { plannedAmount: { [Op.gt]: 0 } },
      );
      await check(
        "GoalItems",
        "boughtAmount",
        "goal_items_bought_amount_positive",
        { boughtAmount: { [Op.gt]: 0 } },
      );
      await check("GoalItems", "boughtById", "goal_items_bought_complete", {
        [Op.or]: [
          { boughtById: null, boughtAmount: null, boughtAt: null },
          {
            boughtById: { [Op.ne]: null },
            boughtAmount: { [Op.ne]: null },
            boughtAt: { [Op.ne]: null },
          },
        ],
      });

      await queryInterface.createTable(
        "GoalMessages",
        {
          id,
          goalId: reference("Goals"),
          userId: reference("Users"),
          type: { type: Sequelize.STRING(10), allowNull: false },
          text: { type: Sequelize.STRING(500), allowNull: false },
          ...timestamps,
        },
        options,
      );
      await queryInterface.addIndex("GoalMessages", ["goalId", "id"], options);
      await check("GoalMessages", "type", "goal_messages_type_valid", {
        type: ["message", "event"],
      });
      await check("GoalMessages", "text", "goal_messages_text_not_blank", notBlank("text"));
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const options = { transaction };
      await queryInterface.dropTable("GoalMessages", options);
      await queryInterface.dropTable("GoalItems", options);
      await queryInterface.removeColumn("GoalContributions", "userId", options);
      await queryInterface.dropTable("GoalMembers", options);
      await queryInterface.removeColumn("Goals", "color", options);
      await queryInterface.removeColumn("Goals", "inviteCode", options);
      await queryInterface.removeColumn("Goals", "kind", options);
    });
  },
};
