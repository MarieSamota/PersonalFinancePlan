const HttpError = require("../utils/httpError");
const { MAX_INT } = require("../validators/fields");

function parseId(value) {
  const id = Number(value);
  if (!/^\d{1,10}$/.test(value) || id < 1 || id > MAX_INT) {
    return null;
  }
  return id;
}

function validateId(req, res, next, value) {
  const id = parseId(value);
  if (id === null) {
    return next(
      new HttpError(400, `id должен быть целым числом от 1 до ${MAX_INT}`),
    );
  }

  req.recordId = id;
  next();
}

function validateVersionId(req, res, next, value) {
  const id = parseId(value);
  if (id === null) {
    return next(
      new HttpError(400, `Номер версии должен быть целым числом от 1 до ${MAX_INT}`),
    );
  }

  req.versionId = id;
  next();
}

module.exports = validateId;
module.exports.validateVersionId = validateVersionId;
