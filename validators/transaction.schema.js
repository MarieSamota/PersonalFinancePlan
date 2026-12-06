const Joi = require("joi");
const { fields } = require("./fields");

const TYPES = ["income", "expense"];

const transactionSchema = Joi.object({
  amount: fields.amount.required(),
  type: Joi.string()
    .valid(...TYPES)
    .required()
    .messages({ "any.only": "Поле type может быть только income или expense" }),
  category: fields.requiredText(50).required(),
  date: fields.date,
  description: fields.optionalText(200),
  isRecurring: fields.boolean,
});

const transactionQuerySchema = Joi.object({
  type: Joi.string()
    .valid(...TYPES)
    .messages({ "any.only": "Параметр type может быть только income или expense" }),
  category: fields.text(50),
  search: fields.text(100).allow(""),
});

module.exports = { transactionSchema, transactionQuerySchema };
