const Joi = require("joi");

function checkPassword(value, helpers) {
  if (value.length < 6 || value.length > 16) {
    return value;
  }
  if (!/\p{L}/u.test(value) || !/\d/.test(value)) {
    return helpers.error("password.weak");
  }
  return value;
}

const email = Joi.string()
  .trim()
  .lowercase()
  .max(253)
  .email({ tlds: false })
  .required()
  .label("Почта");

const loginSchema = Joi.object({
  email,
  password: Joi.string().max(16).required().label("Пароль"),
});

const registerSchema = Joi.object({
  email,
  password: Joi.string()
    .min(6)
    .max(16)
    .custom(checkPassword)
    .required()
    .label("Пароль"),
});

module.exports = { loginSchema, registerSchema };
