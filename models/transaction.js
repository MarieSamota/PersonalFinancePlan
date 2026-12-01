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
        type: DataTypes.DECIMAL,
        get() {
          const value = this.getDataValue("amount");
          return value == null ? value : Number(value);
        },
      },
      type: DataTypes.STRING,
      category: DataTypes.STRING,
      date: DataTypes.DATEONLY,
      description: DataTypes.STRING,
      isRecurring: DataTypes.BOOLEAN,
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
