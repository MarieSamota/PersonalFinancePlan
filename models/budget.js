"use strict";
const { Model } = require("sequelize");
const { toNumber, trimSetter } = require("../utils/validators");

module.exports = (sequelize, DataTypes) => {
  class Budget extends Model {
    static associate(models) {
      Budget.belongsTo(models.User, { as: "user", foreignKey: "userId" });
      Budget.belongsTo(models.Team, { as: "team", foreignKey: "teamId" });
    }
  }
  Budget.init(
    {
      userId: DataTypes.INTEGER,
      teamId: DataTypes.INTEGER,
      category: {
        type: DataTypes.STRING(50),
        allowNull: false,
        set: trimSetter("category"),
      },
      limitAmount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        get() {
          return toNumber(this.getDataValue("limitAmount"));
        },
      },
      startMonth: {
        type: DataTypes.STRING(7),
        allowNull: false,
      },
      periodMonths: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      isRecurring: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      version: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
    },
    {
      sequelize,
      modelName: "Budget",
    },
  );
  return Budget;
};
