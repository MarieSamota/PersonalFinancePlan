const HttpError = require("../utils/httpError");
const { parseId } = require("../utils/parseId");

function validateId(req, res, next, value) {
  if (parseId(value) === null) {
    return next(
      new HttpError(
        400,
        "Номер в адресе должен быть целым положительным числом",
      ),
    );
  }
  next();
}

module.exports = validateId;
