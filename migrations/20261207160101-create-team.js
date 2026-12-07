"use strict";
module.exports = {
  async up(queryInterface, Sequelize) {
    const { Op } = Sequelize;
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        "Teams",
        {
          id: {
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
            type: Sequelize.INTEGER,
          },
          title: {
            type: Sequelize.STRING(50),
            allowNull: false,
          },
          inviteCode: {
            type: Sequelize.STRING(6),
            allowNull: false,
            unique: true,
          },
          ownerId: {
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
      await queryInterface.addIndex("Teams", ["ownerId"], { transaction });
      await queryInterface.addConstraint("Teams", {
        fields: ["title"],
        type: "check",
        name: "teams_title_not_blank",
        where: Sequelize.where(Sequelize.fn("btrim", Sequelize.col("title")), {
          [Op.ne]: "",
        }),
        transaction,
      });
      await queryInterface.addConstraint("Teams", {
        fields: ["inviteCode"],
        type: "check",
        name: "teams_invite_code_format",
        where: { inviteCode: { [Op.regexp]: "^[A-Z0-9]{6}$" } },
        transaction,
      });
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable("Teams");
  },
};
