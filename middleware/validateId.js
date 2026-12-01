const HttpError = require("../utils/httpError");
const { MAX_INT } = require("../validators/fields");

function validateId(req, res, next, value) {
  const id = Number(value);
  if (!/^\d{1,10}$/.test(value) || id < 1 || id > MAX_INT) {
    return next(
      new HttpError(400, `id должен быть целым числом от 1 до ${MAX_INT}`),
    );
  }

  req.recordId = id;
  next();
}

module.exports = validateId;
