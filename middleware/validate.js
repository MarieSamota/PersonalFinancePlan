const { bodyMessages, queryMessages } = require("../validators/messages");

function toDetails(error) {
  return error.details.map((detail) =>
    detail.path.length > 0
      ? { field: detail.path.join("."), message: detail.message }
      : { message: detail.message },
  );
}

function check(schema, data, messages) {
  return schema.validate(data, {
    abortEarly: false,
    messages,
    errors: { wrap: { label: ["«", "»"] } },
  });
}

function validateBody(schema) {
  return (req, res, next) => {
    if (req.body === undefined) {
      return res.status(400).json({
        error:
          "Тело запроса должно быть JSON-объектом (заголовок Content-Type: application/json)",
      });
    }

    const { error, value } = check(schema, req.body, bodyMessages);
    if (error) {
      return res
        .status(400)
        .json({ error: "Ошибка валидации", details: toDetails(error) });
    }

    req.body = value;
    next();
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    const repeated = Object.keys(req.query).filter((key) =>
      Array.isArray(req.query[key]),
    );
    if (repeated.length > 0) {
      return res.status(400).json({
        error: "Ошибка в параметрах запроса",
        details: repeated.map((field) => ({
          field,
          message: `Параметр ${field} должен быть указан один раз`,
        })),
      });
    }

    const { error, value } = check(schema, req.query, queryMessages);
    if (error) {
      return res
        .status(400)
        .json({ error: "Ошибка в параметрах запроса", details: toDetails(error) });
    }

    req.validatedQuery = value;
    next();
  };
}

module.exports = { check, validateBody, validateQuery };
