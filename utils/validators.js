function isDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function isAmount(value) {
  return (
    (typeof value === "number" || typeof value === "string") &&
    /^-?\d+(\.\d{1,2})?$/.test(String(value))
  );
}

function trimSetter(field) {
  return function set(value) {
    this.setDataValue(field, typeof value === "string" ? value.trim() : value);
  };
}

function toNumber(value) {
  return value === null || value === undefined ? value : Number(value);
}

module.exports = { isAmount, isDateOnly, toNumber, trimSetter };
