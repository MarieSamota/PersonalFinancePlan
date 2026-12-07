"use strict";
const { Model } = require("sequelize");
const { trimSetter } = require("../utils/validators");

module.exports = (sequelize, DataTypes) => {
  class GoalMessage extends Model {
    static associate(models) {
      GoalMessage.belongsTo(models.Goal, { as: "goal", foreignKey: "goalId" });
      GoalMessage.belongsTo(models.User, { as: "user", foreignKey: "userId" });
    }
  }
  GoalMessage.init(
    {
      goalId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      type: {
        type: DataTypes.STRING(10),
        allowNull: false,
        validate: {
          isIn: {
            args: [["message", "event"]],
            msg: "Тип записи – message или event",
          },
        },
      },
      text: {
        type: DataTypes.STRING(500),
        allowNull: false,
        set: trimSetter("text"),
        validate: {
          notNull: { msg: "Сообщение не может быть пустым" },
          isString(value) {
            if (typeof value !== "string") {
              throw new Error("Сообщение должно быть строкой");
            }
          },
          notEmpty: { msg: "Сообщение не может быть пустым" },
          len: {
            args: [0, 500],
            msg: "Сообщение – не длиннее 500 символов",
          },
        },
      },
    },
    {
      sequelize,
      modelName: "GoalMessage",
    },
  );
  return GoalMessage;
};
