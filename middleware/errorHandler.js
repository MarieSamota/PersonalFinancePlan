const {
  ConnectionError,
  DatabaseError,
  ForeignKeyConstraintError,
  UniqueConstraintError,
  ValidationError,
} = require("sequelize");
const HttpError = require("../utils/httpError");

const DB_CHECK_CODES = ["23502", "23514", "22001", "22003"];
const MISSING = { goalId: "Цель не найдена", teamId: "Команда не найдена" };

function describeError(err) {
  if (err instanceof HttpError) {
    return { status: err.status, body: { error: err.message } };
  }
  if (err.type === "entity.parse.failed") {
    return { status: 400, body: { error: "Некорректный JSON в теле запроса" } };
  }
  if (err.type === "entity.too.large") {
    return { status: 413, body: { error: "Слишком большое тело запроса" } };
  }
  if (err instanceof UniqueConstraintError) {
    return { status: 409, body: { error: "Такая запись уже существует" } };
  }
  if (err instanceof ForeignKeyConstraintError) {
    const field = err.parent?.constraint?.split("_")[1];
    return { status: 404, body: { error: MISSING[field] ?? "Запись не найдена" } };
  }
  if (err instanceof ValidationError) {
    return {
      status: 400,
      body: {
        error: "Ошибка валидации",
        details: err.errors.map((e) => ({ field: e.path, message: e.message })),
      },
    };
  }
  if (
    err instanceof DatabaseError &&
    DB_CHECK_CODES.includes(err.parent?.code)
  ) {
    return {
      status: 400,
      body: { error: "Данные не прошли проверку базы данных" },
    };
  }
  if (err.status >= 400 && err.status < 500) {
    return { status: err.status, body: { error: "Некорректный запрос" } };
  }
  if (err instanceof ConnectionError || err instanceof DatabaseError) {
    return { status: 500, body: { error: "Проблема с базой данных" } };
  }
  return {
    status: 500,
    body: {
      error:
        "Внутренняя ошибка сервера. Попробуйте обновить страницу или вернуться позже",
    },
  };
}

function notFound(req, res) {
  res.status(404).json({ error: "Маршрут не найден" });
}

function errorHandler(err, req, res, next) {
  const { status, body } = describeError(err);
  if (status === 500) {
    console.error(err);
  }
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
