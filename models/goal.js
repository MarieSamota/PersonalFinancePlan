"use strict";
const { Model } = require("sequelize");
const toOrderedJSON = require("../utils/toOrderedJSON");

module.exports = (sequelize, DataTypes) => {
  class Goal extends Model {
    toJSON() {
      return toOrderedJSON(this);
    }
  }

  Goal.init(
    {
      title: DataTypes.STRING(50),
      targetAmount: {
        type: DataTypes.DECIMAL(17, 2),
        get() {
          const value = this.getDataValue("targetAmount");
          return value == null ? value : Number(value);
        },
      },
      savedAmount: {
        type: DataTypes.DECIMAL(17, 2),
        defaultValue: 0,
        get() {
          const value = this.getDataValue("savedAmount");
          return value == null ? value : Number(value);
        },
      },
      deadline: DataTypes.DATEONLY,
      ownerId: DataTypes.INTEGER,
      version: {
        type: DataTypes.INTEGER,
        defaultValue: 1,
      },
    },
    {
      sequelize,
      modelName: "Goal",
    },
  );

  return Goal;
};
