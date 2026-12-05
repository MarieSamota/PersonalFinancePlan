"use strict";
const { Model } = require("sequelize");
const toOrderedJSON = require("../utils/toOrderedJSON");

module.exports = (sequelize, DataTypes) => {
  class Transaction extends Model {
    toJSON() {
      return toOrderedJSON(this);
    }
  }

  Transaction.init(
    {
      amount: {
        type: DataTypes.DECIMAL(17, 2),
        get() {
          const value = this.getDataValue("amount");
          return value == null ? value : Number(value);
        },
      },
      type: DataTypes.STRING(7),
      category: DataTypes.STRING(50),
      date: DataTypes.DATEONLY,
      description: {
        type: DataTypes.STRING(50),
        defaultValue: "",
      },
      isRecurring: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      version: {
        type: DataTypes.INTEGER,
        defaultValue: 1,
      },
    },
    {
      sequelize,
      modelName: "Transaction",
    },
  );

  return Transaction;
};
