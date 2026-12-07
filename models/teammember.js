"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class TeamMember extends Model {
    static associate(models) {
      TeamMember.belongsTo(models.Team, { as: "team", foreignKey: "teamId" });
      TeamMember.belongsTo(models.User, { as: "user", foreignKey: "userId" });
    }
  }
  TeamMember.init(
    {
      teamId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: "TeamMember",
      indexes: [{ unique: true, fields: ["teamId", "userId"] }],
    },
  );
  return TeamMember;
};
