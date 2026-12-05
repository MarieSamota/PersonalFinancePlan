"use strict";
const { Model } = require("sequelize");
const toOrderedJSON = require("../utils/toOrderedJSON");

module.exports = (sequelize, DataTypes) => {
  class Budget extends Model {
    toJSON() {
      return toOrderedJSON(this);
    }
  }

  Budget.init(
    {
      category: DataTypes.STRING(50),
      limitAmount: {
        type: DataTypes.DECIMAL(17, 2),
        get() {
          const value = this.getDataValue("limitAmount");
          return value == null ? value : Number(value);
        },
      },
      month: DataTypes.STRING(7),
      ownerId: DataTypes.INTEGER,
      version: {
        type: DataTypes.INTEGER,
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
