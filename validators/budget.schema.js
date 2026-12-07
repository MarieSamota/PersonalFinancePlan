const Joi = require("joi");
const { fields } = require("./fields");

const budgetFields = {
  category: fields.requiredText(50).required().label("Категория"),
  limitAmount: fields.amount.required().label("Лимит"),
  startMonth: fields.month.required().label("Первый месяц"),
  periodMonths: Joi.number().strict().integer().min(1).max(12).label("Период"),
  isRecurring: fields.boolean.label("Повторять"),
};

const budgetCreateSchema = Joi.object({
  teamId: fields.id.strict().allow(null).label("Команда"),
  ...budgetFields,
  periodMonths: budgetFields.periodMonths.default(1),
  isRecurring: budgetFields.isRecurring.default(true),
});

const budgetUpdateSchema = Joi.object({
  ...budgetFields,
  version: Joi.number().strict().integer().min(1).required().label("Версия"),
});

const budgetQuerySchema = Joi.object({
  teamId: fields.id,
});

module.exports = { budgetCreateSchema, budgetUpdateSchema, budgetQuerySchema };
