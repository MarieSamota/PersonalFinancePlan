const { Op } = require("sequelize");
const HttpError = require("./httpError");

const MAIN_ONLY = "Это действие доступно только главному пользователю";
const READ_ONLY = "Чужую личную запись можно только просматривать";

function visibleWhere(user) {
  if (user.isMain) {
    return {};
  }
  return { [Op.or]: [{ ownerId: null }, { ownerId: user.id }] };
}

async function findVisible(Model, user, id, notFoundMessage) {
  const record = await Model.findOne({ where: { id, ...visibleWhere(user) } });
  if (!record) {
    throw new HttpError(404, notFoundMessage);
  }
  return record;
}

function checkEdit(user, record) {
  if (record.ownerId === null) {
    if (!user.isMain) {
      throw new HttpError(403, MAIN_ONLY);
    }
    return;
  }
  if (record.ownerId !== user.id) {
    throw new HttpError(403, READ_ONLY);
  }
}

async function findEditable(Model, user, id, notFoundMessage) {
  const record = await findVisible(Model, user, id, notFoundMessage);
  checkEdit(user, record);
  return record;
}

function ownerFor(user, body) {
  const { personal, ...data } = body;
  if (!personal && !user.isMain) {
    throw new HttpError(403, MAIN_ONLY);
  }
  return { ...data, ownerId: personal ? user.id : null };
}

module.exports = {
  visibleWhere,
  findVisible,
  checkEdit,
  findEditable,
  ownerFor,
};
