const { ConnectionError, DatabaseError } = require("sequelize");
const HttpError = require("../utils/httpError");

function isApiRequest(req) {
  return /^\/api(?:[/?]|$)/.test(req.originalUrl);
}

function describeServerError(err) {
  if (err instanceof ConnectionError || err instanceof DatabaseError) {
    return "Проблема с базой данных";
  }
  return "Внутренняя ошибка сервера. Попробуйте обновить страницу или вернуться позже";
}

function describeApiError(err) {
  if (err instanceof HttpError) {
    const body = { error: err.message };
    if (err.details) {
      body.details = err.details;
    }
    return { status: err.status, body };
  }
  if (err.type === "entity.parse.failed") {
    return { status: 400, body: { error: "Некорректный JSON в теле запроса" } };
  }
  if (err.type === "entity.too.large") {
    return { status: 413, body: { error: "Слишком большое тело запроса" } };
  }
  if (err.status >= 400 && err.status < 500) {
    return { status: err.status, body: { error: "Некорректный запрос" } };
  }
  return { status: 500, body: { error: describeServerError(err) } };
}

function notFound(req, res) {
  if (isApiRequest(req)) {
    return res.status(404).json({ error: "Маршрут не найден" });
  }
  res.status(404).render("404", { title: "Страница не найдена" });
}

function errorHandler(err, req, res, next) {
  if (isApiRequest(req)) {
    const { status, body } = describeApiError(err);
    if (status === 500) {
      console.error(err);
    }
    return res.status(status).json(body);
  }

  console.error(err);

  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) {
    return res.status(500).render("500", {
      title: "Ошибка сервера",
      message: describeServerError(err),
    });
  }
  res.status(status).render("404", { title: "Страница не найдена" });
}

module.exports = { notFound, errorHandler };
