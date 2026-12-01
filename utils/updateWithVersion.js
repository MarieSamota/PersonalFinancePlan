const HttpError = require("./httpError");

const CONFLICT_MESSAGE =
  "Запись уже изменена другим пользователем. Получите её заново и повторите изменение";

async function updateWithVersion(Model, id, data, notFoundMessage) {
  const { version, ...fields } = data;

  const [count, rows] = await Model.update(
    { ...fields, version: version + 1 },
    { where: { id, version }, returning: true },
  );
  if (count === 1) {
    return rows[0];
  }

  const exists = await Model.findByPk(id);
  if (!exists) {
    throw new HttpError(404, notFoundMessage);
  }
  throw new HttpError(409, CONFLICT_MESSAGE);
}

module.exports = { updateWithVersion, CONFLICT_MESSAGE };
