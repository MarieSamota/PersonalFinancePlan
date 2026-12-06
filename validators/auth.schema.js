const Joi = require("joi");

const credentialsSchema = Joi.object({
  email: Joi.string().trim().lowercase().max(254).email({ tlds: false }).required(),
  password: Joi.string().max(72).required(),
});

module.exports = { credentialsSchema };
