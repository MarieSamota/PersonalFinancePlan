"use strict";
const { Model } = require("sequelize");
const {
  isAmount,
  isDateOnly,
  toNumber,
  trimSetter,
} = require("../utils/validators");
const { GOAL_KINDS, GOAL_COLORS } = require("../utils/goals");
const { round } = require("../utils/money");

function sum(list, field) {
  return (list ?? []).reduce((total, row) => total + (row[field] ?? 0), 0);
}

module.exports = (sequelize, DataTypes) => {
  class Goal extends Model {
    static associate(models) {
      Goal.belongsTo(models.User, { as: "user", foreignKey: "userId" });
      Goal.hasMany(models.GoalContribution, {
        as: "contributions",
        foreignKey: "goalId",
      });
      Goal.hasMany(models.GoalMember, { as: "members", foreignKey: "goalId" });
      Goal.hasMany(models.GoalItem, { as: "items", foreignKey: "goalId" });
      Goal.hasMany(models.GoalMessage, {
        as: "messages",
        foreignKey: "goalId",
      });
    }

    isReached() {
      return this.savedAmount >= this.targetAmount;
    }
  }
  Goal.init(
    {
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING(100),
        allowNull: false,
        set: trimSetter("title"),
        validate: {
          notNull: { msg: "Название цели обязательно" },
          isString(value) {
            if (typeof value !== "string") {
              throw new Error("Название цели должно быть строкой");
            }
          },
          notEmpty: { msg: "Название цели обязательно" },
          len: {
            args: [0, 100],
            msg: "Название цели – не длиннее 100 символов",
          },
        },
      },
      targetAmount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        get() {
          return toNumber(this.getDataValue("targetAmount"));
        },
        validate: {
          notNull: { msg: "Сумма цели обязательна" },
          amountFormat(value) {
            if (!isAmount(value)) {
              throw new Error(
                "Сумма цели должна быть числом (не больше 2 знаков после запятой)",
              );
            }
          },
          min: { args: [1], msg: "Сумма цели должна быть не меньше 1" },
          max: { args: [9999999999.99], msg: "Сумма цели слишком большая" },
        },
      },
      deadline: {
        type: DataTypes.DATEONLY,
        validate: {
          dateFormat(value) {
            if (!isDateOnly(value)) {
              throw new Error("Срок должен быть в формате ГГГГ-ММ-ДД");
            }
          },
        },
      },
      tags: {
        type: DataTypes.ARRAY(DataTypes.STRING(50)),
        allowNull: false,
        defaultValue: [],
        validate: {
          tagLength(value) {
            if (value.some((tag) => [...tag].length > 50)) {
              throw new Error("Тег – не длиннее 50 символов");
            }
          },
        },
      },
      kind: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: "save",
        validate: {
          isIn: {
            args: [GOAL_KINDS],
            msg: "Тип цели – save или debt",
          },
        },
      },
      inviteCode: {
        type: DataTypes.STRING(6),
        unique: true,
      },
      color: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: "fog",
        validate: {
          isIn: {
            args: [GOAL_COLORS],
            msg: "Неизвестный цвет цели",
          },
        },
      },
      isShared: {
        type: DataTypes.VIRTUAL,
        get() {
          return Boolean(this.inviteCode);
        },
      },
      savedAmount: {
        type: DataTypes.VIRTUAL,
        get() {
          return round(
            sum(this.contributions, "amount") + sum(this.items, "boughtAmount"),
          );
        },
      },
      progress: {
        type: DataTypes.VIRTUAL,
        get() {
          if (this.isReached()) {
            return 100;
          }
          return Math.floor((this.savedAmount / this.targetAmount) * 100);
        },
      },
      status: {
        type: DataTypes.VIRTUAL,
        get() {
          return this.isReached() ? "reached" : "active";
        },
      },
    },
    {
      sequelize,
      modelName: "Goal",
    },
  );
  return Goal;
};
