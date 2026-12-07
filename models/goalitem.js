"use strict";
const { Model } = require("sequelize");
const { isAmount, toNumber, trimSetter } = require("../utils/validators");

function amountField(DataTypes, field, label) {
  return {
    type: DataTypes.DECIMAL(12, 2),
    get() {
      return toNumber(this.getDataValue(field));
    },
    validate: {
      amountFormat(value) {
        if (!isAmount(value)) {
          throw new Error(
            `${label} должна быть числом (не больше 2 знаков после запятой)`,
          );
        }
      },
      min: { args: [0.01], msg: `${label} должна быть больше нуля` },
      max: { args: [9999999999.99], msg: `${label} слишком большая` },
    },
  };
}

module.exports = (sequelize, DataTypes) => {
  class GoalItem extends Model {
    static associate(models) {
      GoalItem.belongsTo(models.Goal, { as: "goal", foreignKey: "goalId" });
      GoalItem.belongsTo(models.User, { as: "addedBy", foreignKey: "addedById" });
      GoalItem.belongsTo(models.User, { as: "boughtBy", foreignKey: "boughtById" });
    }
  }
  GoalItem.init(
    {
      goalId: {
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
      plannedAmount: amountField(DataTypes, "plannedAmount", "Примерная цена"),
      addedById: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      boughtById: {
        type: DataTypes.INTEGER,
      },
      boughtAmount: amountField(DataTypes, "boughtAmount", "Сумма покупки"),
      boughtAt: {
        type: DataTypes.DATE,
      },
    },
    {
      sequelize,
      modelName: "GoalItem",
    },
  );
  return GoalItem;
};
