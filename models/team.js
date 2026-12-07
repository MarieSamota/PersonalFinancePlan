"use strict";
const { Model } = require("sequelize");
const { trimSetter } = require("../utils/validators");

module.exports = (sequelize, DataTypes) => {
  class Team extends Model {
    static associate(models) {
      Team.belongsTo(models.User, { as: "owner", foreignKey: "ownerId" });
      Team.hasMany(models.TeamMember, { as: "members", foreignKey: "teamId" });
      Team.hasMany(models.Budget, { as: "budgets", foreignKey: "teamId" });
      Team.hasMany(models.Transaction, {
        as: "transactions",
        foreignKey: "teamId",
      });
    }

    static findForMember(id, userId) {
      return Team.findOne({
        where: { id },
        include: { association: "members", where: { userId }, attributes: [] },
      });
    }
  }
  Team.init(
    {
      title: {
        type: DataTypes.STRING(50),
        allowNull: false,
        set: trimSetter("title"),
      },
      inviteCode: {
        type: DataTypes.STRING(6),
        allowNull: false,
        unique: true,
      },
      ownerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: "Team",
    },
  );
  return Team;
};
