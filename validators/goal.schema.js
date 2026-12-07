const Joi = require("joi");
const { fields } = require("./fields");

const MAX_TAGS = 20;

const goalFields = {
  title: fields.requiredText(100),
  targetAmount: fields.amount.min(1),
  deadline: fields.date.allow(null),
  tags: Joi.array().items(fields.text(50)).max(MAX_TAGS),
};

const goalCreateSchema = Joi.object({
  ...goalFields,
  title: goalFields.title.required(),
  targetAmount: goalFields.targetAmount.required(),
});

const goalUpdateSchema = Joi.object(goalFields).min(1);

const contributionFields = {
  amount: fields.amount,
  date: fields.date,
  note: fields.optionalText(200),
};

const contributionCreateSchema = Joi.object({
  ...contributionFields,
  amount: contributionFields.amount.required(),
});

const contributionUpdateSchema = Joi.object(contributionFields).min(1);

const tagSchema = Joi.object({ tag: fields.text(50).required() });

const goalQuerySchema = Joi.object({
  tag: fields.text(50),
  search: fields.text(100).allow(""),
  status: Joi.string()
    .valid("active", "reached")
    .messages({ "any.only": "Параметр status может быть только active или reached" }),
  page: Joi.number().integer().min(1).max(1000000).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
});

module.exports = {
  MAX_TAGS,
  goalCreateSchema,
  goalUpdateSchema,
  contributionCreateSchema,
  contributionUpdateSchema,
  tagSchema,
  goalQuerySchema,
};
