const Joi = require("joi");
const { isDateOnly } = require("../utils/validators");

const MAX_YEARS = 125;
const MAX_AMOUNT = 9999999999.99;
const HAS_LETTER = /\p{L}/u;
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

function checkLetter(value, helpers) {
  if (value !== "" && !HAS_LETTER.test(value)) {
    return helpers.error("string.letter");
  }
  return value;
}

function checkAmount(value, helpers) {
  if (!AMOUNT_PATTERN.test(String(Math.abs(value)))) {
    return helpers.error("number.decimals");
  }
  return value;
}

function checkDate(value, helpers) {
  if (!isDateOnly(value)) {
    return helpers.error("date.format");
  }
  const year = Number(value.slice(0, 4));
  if (Math.abs(year - new Date().getFullYear()) > MAX_YEARS) {
    return helpers.error("date.range", { years: MAX_YEARS });
  }
  return value;
}

function checkMonth(value, helpers) {
  if (!/^\d{4}-\d{2}$/.test(value) || !isDateOnly(`${value}-01`)) {
    return helpers.error("month.format");
  }
  const year = Number(value.slice(0, 4));
  if (Math.abs(year - new Date().getFullYear()) > MAX_YEARS) {
    return helpers.error("date.range", { years: MAX_YEARS });
  }
  return value;
}

function text(max) {
  return Joi.string()
    .trim()
    .pattern(CONTROL_CHARS, { invert: true })
    .custom((value, helpers) =>
      [...value].length > max ? helpers.error("string.max", { limit: max }) : value,
    );
}

const fields = {
  text,
  requiredText: (max) => text(max).custom(checkLetter),
  optionalText: (max) => text(max).allow(""),
  amount: Joi.number().strict().positive().max(MAX_AMOUNT).custom(checkAmount),
  date: Joi.string().custom(checkDate),
  month: Joi.string().custom(checkMonth),
  id: Joi.number().integer().min(1).max(2147483647),
  boolean: Joi.boolean().strict(),
  inviteCode: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9]{6}$/)
    .messages({
      "string.pattern.base": "Код приглашения – 6 латинских букв и цифр",
    }),
};

module.exports = { fields };
