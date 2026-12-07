"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class GoalMember extends Model {
    static associate(models) {
      GoalMember.belongsTo(models.Goal, { as: "goal", foreignKey: "goalId" });
      GoalMember.belongsTo(models.User, { as: "user", foreignKey: "userId" });
    }
  }
  GoalMember.init(
    {
      goalId: {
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
      modelName: "GoalMember",
      indexes: [{ unique: true, fields: ["goalId", "userId"] }],
    },
  );
  return GoalMember;
};
