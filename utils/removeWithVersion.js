const db = require("../models/index");
const HttpError = require("./httpError");
const editors = require("./editors");

const CHANGED_BEFORE_DELETE =
  "Запись изменена другим пользователем после того, как вы её открыли. Посмотрите изменения и повторите удаление";

async function removeWithVersion(Model, resource, id, version, notFoundMessage) {
  const where = version === undefined ? { id } : { id, version };
  const deletedCount = await Model.destroy({ where });
  if (deletedCount === 0) {
    const exists = await Model.findByPk(id);
    if (!exists) {
      throw new HttpError(404, notFoundMessage);
    }
    throw new HttpError(409, CHANGED_BEFORE_DELETE);
  }
  await db.PendingVersion.destroy({ where: { resource, recordId: id } });
  editors.clear(resource, id);
}

module.exports = removeWithVersion;
