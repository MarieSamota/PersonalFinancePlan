const Joi = require("joi");
const { fields } = require("./fields");
const { monthIndex } = require("../utils/months");

const MAX_MONTHS = 24;

function checkPeriod(value, helpers) {
  const length = monthIndex(value.to) - monthIndex(value.from) + 1;
  if (length < 1) {
    return helpers.error("period.order");
  }
  if (length > MAX_MONTHS) {
    return helpers.error("period.long", { max: MAX_MONTHS });
  }
  return value;
}

const analyticsQuerySchema = Joi.object({
  from: fields.month.required(),
  to: fields.month.required(),
})
  .custom(checkPeriod)
  .messages({
    "period.order": "Месяц from не может быть позже месяца to",
    "period.long": "Период не может быть длиннее {#max} месяцев",
  });

module.exports = { analyticsQuerySchema };
