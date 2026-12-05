const Joi = require("joi");
const { fields, sortBy } = require("./fields");
const { today } = require("../utils/dates");

const TYPES = ["income", "expense"];

const editable = {
  amount: fields.amount,
  type: Joi.string()
    .valid(...TYPES)
    .messages({ "any.only": "Поле type должно быть income или expense" }),
  category: fields.requiredText,
  date: fields.date,
  description: fields.optionalText,
  isRecurring: fields.boolean,
};

const create = Joi.object({
  amount: editable.amount.required(),
  type: editable.type.required(),
  category: editable.category.required(),
  date: editable.date.default(today),
  description: editable.description.default(""),
  isRecurring: editable.isRecurring.default(false),
});

const replace = create.keys({
  version: fields.version.required(),
});

const patch = Joi.object({
  ...editable,
  version: fields.version.required(),
}).or(...Object.keys(editable));

const query = Joi.object({
  auth: fields.auth,
  type: Joi.string()
    .valid(...TYPES)
    .messages({ "any.only": "Параметр type может быть только income или expense" }),
  category: fields.search,
  search: fields.search,
  sort: sortBy("id", "date", "amount", "category"),
  order: fields.order,
});

const remove = Joi.object({
  auth: fields.auth,
  version: fields.queryVersion,
});

module.exports = { create, replace, patch, query, remove };
