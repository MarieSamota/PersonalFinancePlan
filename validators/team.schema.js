const Joi = require("joi");
const { fields } = require("./fields");

const teamSchema = Joi.object({
  title: fields.requiredText(50).required().label("Название"),
});

const joinSchema = Joi.object({
  code: fields.inviteCode.required().label("Код приглашения"),
});

module.exports = { teamSchema, joinSchema };
