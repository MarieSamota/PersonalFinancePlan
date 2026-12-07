const Joi = require("joi");
const { fields } = require("./fields");

const TYPES = ["income", "expense"];

const transactionSchema = Joi.object({
  amount: fields.amount.required().label("Сумма"),
  type: Joi.string()
    .valid(...TYPES)
    .required()
    .label("Тип")
    .messages({ "any.only": "Поле {#label} может быть только income или expense" }),
  category: fields.requiredText(50).required().label("Категория"),
  date: fields.date.label("Дата"),
  description: fields.optionalText(200).label("Описание"),
  isRecurring: fields.boolean.label("Регулярный"),
  teamId: Joi.when("type", {
    is: "income",
    then: Joi.valid(null).messages({
      "any.only": "Доход нельзя отнести к команде",
    }),
    otherwise: fields.id.strict().allow(null),
  }).label("Команда"),
});

const transactionQuerySchema = Joi.object({
  type: Joi.string()
    .valid(...TYPES)
    .messages({ "any.only": "Параметр type может быть только income или expense" }),
  category: fields.text(50),
  search: fields.text(100).allow(""),
});

module.exports = { transactionSchema, transactionQuerySchema };
