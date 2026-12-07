const Joi = require("joi");

function checkPassword(value, helpers) {
  if (value.length < 8 || value.length > 72) {
    return value;
  }
  if (!/\p{L}/u.test(value) || !/\d/.test(value)) {
    return helpers.error("password.weak");
  }
  if (Buffer.byteLength(value) > 72) {
    return helpers.error("password.long");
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
  password: Joi.string().max(72).required().label("Пароль"),
});

const registerSchema = Joi.object({
  email,
  password: Joi.string()
    .min(8)
    .max(72)
    .custom(checkPassword)
    .required()
    .label("Пароль"),
});

module.exports = { loginSchema, registerSchema };
