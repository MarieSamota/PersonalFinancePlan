function parseUser(value) {
  if (typeof value !== "string" || !/^[1-9]\d{0,8}$/.test(value)) {
    return null;
  }
  return Number(value);
}

module.exports = { parseUser };
