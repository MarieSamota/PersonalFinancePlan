const Joi = require("joi");
const { fields } = require("./fields");
const { GOAL_KINDS, GOAL_COLORS } = require("../utils/goals");

const MAX_TAGS = 20;

const goalFields = {
  title: fields.requiredText(100).label("Название"),
  targetAmount: fields.amount.min(1).label("Сумма цели"),
  deadline: fields.date.allow(null).label("Срок"),
  tags: Joi.array().items(fields.text(50).label("Тег")).max(MAX_TAGS).label("Теги"),
  kind: Joi.string()
    .valid(...GOAL_KINDS)
    .label("Тип цели")
    .messages({ "any.only": "Поле {#label} может быть только save или debt" }),
  color: Joi.string()
    .valid(...GOAL_COLORS)
    .label("Цвет")
    .messages({
      "any.only": `Поле {#label} может быть только одним из: ${GOAL_COLORS.join(", ")}`,
    }),
};

const goalCreateSchema = Joi.object({
  ...goalFields,
  title: goalFields.title.required(),
  targetAmount: goalFields.targetAmount.required(),
  isShared: fields.boolean.label("Общая цель"),
});

const goalUpdateSchema = Joi.object(goalFields).min(1);

const contributionFields = {
  amount: fields.amount.label("Сумма"),
  date: fields.date.label("Дата"),
  note: fields.optionalText(200).label("Заметка"),
};

const contributionCreateSchema = Joi.object({
  ...contributionFields,
  amount: contributionFields.amount.required(),
});

const contributionUpdateSchema = Joi.object(contributionFields).min(1);

const tagSchema = Joi.object({ tag: fields.text(50).required().label("Тег") });

const joinSchema = Joi.object({
  code: fields.inviteCode.required().label("Код приглашения"),
});

const itemFields = {
  title: fields.requiredText(100).label("Название"),
  plannedAmount: fields.amount.allow(null).label("Примерная цена"),
};

const itemCreateSchema = Joi.object({
  ...itemFields,
  title: itemFields.title.required(),
});

const itemUpdateSchema = Joi.object(itemFields).min(1);

const buySchema = Joi.object({ amount: fields.amount.required().label("Сумма") });

const goalQuerySchema = Joi.object({
  tag: fields.text(50),
  search: fields.text(100).allow(""),
  status: Joi.string()
    .valid("active", "reached")
    .messages({ "any.only": "Параметр status может быть только active или reached" }),
  page: Joi.number().integer().min(1).max(1000000).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
});

const messageSchema = Joi.object({
  text: fields.text(500).required().label("Сообщение"),
});

const messagesQuerySchema = Joi.object({
  before: Joi.number().integer().min(1).max(2147483647),
  limit: Joi.number().integer().min(1).max(100).default(50),
});

module.exports = {
  MAX_TAGS,
  goalCreateSchema,
  goalUpdateSchema,
  contributionCreateSchema,
  contributionUpdateSchema,
  tagSchema,
  joinSchema,
  itemCreateSchema,
  itemUpdateSchema,
  buySchema,
  goalQuerySchema,
  messageSchema,
  messagesQuerySchema,
};
