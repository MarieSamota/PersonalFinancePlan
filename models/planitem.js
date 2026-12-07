"use strict";
const { Model } = require("sequelize");
const { isAmount, toNumber, trimSetter } = require("../utils/validators");

module.exports = (sequelize, DataTypes) => {
  class PlanItem extends Model {
    static associate(models) {
      PlanItem.belongsTo(models.SharedPlan, {
        as: "plan",
        foreignKey: "planId",
      });
      PlanItem.belongsTo(models.User, { as: "addedBy", foreignKey: "addedById" });
      PlanItem.belongsTo(models.User, { as: "paidBy", foreignKey: "paidById" });
    }
  }
  PlanItem.init(
    {
      planId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING(100),
        allowNull: false,
        set: trimSetter("title"),
        validate: {
          notNull: { msg: "Название статьи обязательно" },
          isString(value) {
            if (typeof value !== "string") {
              throw new Error("Название статьи должно быть строкой");
            }
          },
          notEmpty: { msg: "Название статьи обязательно" },
          len: {
            args: [0, 100],
            msg: "Название статьи – не длиннее 100 символов",
          },
        },
      },
      amount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        get() {
          return toNumber(this.getDataValue("amount"));
        },
        validate: {
          notNull: { msg: "Сумма статьи обязательна" },
          amountFormat(value) {
            if (!isAmount(value)) {
              throw new Error(
                "Сумма статьи должна быть числом (не больше 2 знаков после запятой)",
              );
            }
          },
          min: { args: [0.01], msg: "Сумма статьи должна быть больше нуля" },
          max: { args: [9999999999.99], msg: "Сумма статьи слишком большая" },
        },
      },
      addedById: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      paidById: {
        type: DataTypes.INTEGER,
      },
    },
    {
      sequelize,
      modelName: "PlanItem",
    },
  );
  return PlanItem;
};
