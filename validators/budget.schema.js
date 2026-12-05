const Joi = require("joi");
const { fields, sortBy } = require("./fields");

const editable = {
  category: fields.requiredText,
  limitAmount: fields.amount,
  month: fields.month,
};

const required = {
  category: editable.category.required(),
  limitAmount: editable.limitAmount.required(),
  month: editable.month.required(),
};

const create = Joi.object({
  ...required,
  personal: fields.boolean.default(false),
});

const replace = Joi.object({
  ...required,
  version: fields.version.required(),
});

const patch = Joi.object({
  ...editable,
  version: fields.version.required(),
}).or(...Object.keys(editable));

const query = Joi.object({
  auth: fields.auth,
  month: fields.month,
  search: fields.search,
  sort: sortBy("id", "month", "category", "limitAmount"),
  order: fields.order,
});

const remove = Joi.object({
  auth: fields.auth,
  version: fields.queryVersion,
});

module.exports = { create, replace, patch, query, remove };
