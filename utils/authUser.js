const MAIN_USER_ID = 1;

function parseUser(value) {
  if (typeof value !== "string" || !/^[1-9]\d{0,8}$/.test(value)) {
    return null;
  }
  return Number(value);
}

function makeUser(id) {
  const isMain = id === MAIN_USER_ID;
  return {
    id,
    isMain,
    name: isMain ? "Главный пользователь" : `Пользователь ${id}`,
  };
}

module.exports = { parseUser, makeUser };
