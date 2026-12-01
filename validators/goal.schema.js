const Joi = require("joi");
const { fields, sortBy } = require("./fields");

const editable = {
  title: fields.requiredText,
  targetAmount: fields.amount,
  savedAmount: fields.nonNegativeAmount,
  deadline: fields.date.allow(null),
};

function checkSaved(value, helpers) {
  if (value.savedAmount > value.targetAmount) {
    return helpers.error("goal.saved");
  }
  return value;
}

const create = Joi.object({
  title: editable.title.required(),
  targetAmount: editable.targetAmount.required(),
  savedAmount: editable.savedAmount.default(0),
  deadline: editable.deadline.default(null),
}).custom(checkSaved);

const replace = create.keys({
  version: fields.version.required(),
});

const patch = Joi.object({
  ...editable,
  version: fields.version.required(),
}).or(...Object.keys(editable));

const query = Joi.object({
  auth: fields.auth,
  search: fields.search,
  sort: sortBy("id", "title", "targetAmount", "savedAmount", "deadline"),
  order: fields.order,
});

module.exports = { create, replace, patch, query };
