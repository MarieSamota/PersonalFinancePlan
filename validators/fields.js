const Joi = require("joi");

const MAX_TEXT = 50;
const MAX_YEARS = 125;
const MAX_INT = 2147483647;
const MAX_AMOUNT = 9999999999999.99;
const HAS_LETTER = /\p{L}/u;
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_PATTERN = /^(\d{4})-(\d{2})$/;

function isYearInRange(year) {
  return Math.abs(year - new Date().getFullYear()) <= MAX_YEARS;
}

function checkLetter(value, helpers) {
  if (!HAS_LETTER.test(value)) {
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
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    return helpers.error("date.format");
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isYearInRange(year)) {
    return helpers.error("date.range", { years: MAX_YEARS });
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return helpers.error("date.format");
  }
  return value;
}

function checkMonth(value, helpers) {
  const match = MONTH_PATTERN.exec(value);
  if (!match) {
    return helpers.error("month.format");
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    return helpers.error("month.format");
  }
  if (!isYearInRange(year)) {
    return helpers.error("date.range", { years: MAX_YEARS });
  }
  return value;
}

const text = Joi.string()
  .trim()
  .max(MAX_TEXT)
  .pattern(CONTROL_CHARS, { invert: true });

const fields = {
  requiredText: text.custom(checkLetter),
  optionalText: text.allow("").custom(checkLetter),
  amount: Joi.number().strict().positive().max(MAX_AMOUNT).custom(checkAmount),
  nonNegativeAmount: Joi.number()
    .strict()
    .min(0)
    .max(MAX_AMOUNT)
    .custom(checkAmount),
  date: Joi.string().custom(checkDate),
  month: Joi.string().custom(checkMonth),
  boolean: Joi.boolean().strict(),
  version: Joi.number().strict().integer().min(1).max(MAX_INT),
  queryVersion: Joi.number().integer().min(1).max(MAX_INT),
  search: text,
  order: Joi.string()
    .valid("asc", "desc")
    .default("asc")
    .messages({ "any.only": "Параметр order может быть только asc или desc" }),
  auth: Joi.any(),
};

function sortBy(...columns) {
  return Joi.string()
    .valid(...columns)
    .default("id")
    .messages({
      "any.only": `Параметр sort может быть только одним из: ${columns.join(", ")}`,
    });
}

module.exports = { fields, sortBy, MAX_INT };
