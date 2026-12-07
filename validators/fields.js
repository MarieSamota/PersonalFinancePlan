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

function text(max) {
  return Joi.string()
    .trim()
    .max(max)
    .pattern(CONTROL_CHARS, { invert: true });
}

const fields = {
  text,
  requiredText: (max) => text(max).custom(checkLetter),
  optionalText: (max) => text(max).allow("").custom(checkLetter),
  amount: Joi.number().strict().positive().max(MAX_AMOUNT).custom(checkAmount),
  date: Joi.string().custom(checkDate),
  boolean: Joi.boolean().strict(),
};

module.exports = { fields };
