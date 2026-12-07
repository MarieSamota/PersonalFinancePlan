const MAX_INT = 2147483647;

function parseId(value) {
  const text = typeof value === "number" ? String(value) : value;
  if (typeof text !== "string" || !/^\d{1,10}$/.test(text)) {
    return null;
  }
  const id = Number(text);
  return id >= 1 && id <= MAX_INT ? id : null;
}

module.exports = { parseId };
