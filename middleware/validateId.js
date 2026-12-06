const HttpError = require("../utils/httpError");
const { MAX_INT } = require("../validators/fields");

function validateId(req, res, next, value) {
  if (!/^\d{1,10}$/.test(value) || Number(value) < 1 || Number(value) > MAX_INT) {
    return next(
      new HttpError(400, `id должен быть целым числом от 1 до ${MAX_INT}`),
    );
  }
  next();
}

module.exports = validateId;
