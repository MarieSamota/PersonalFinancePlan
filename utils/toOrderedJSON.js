function toOrderedJSON(instance) {
  const values = instance.get();
  const columns = Object.keys(instance.constructor.getAttributes());
  return Object.fromEntries(columns.map((column) => [column, values[column]]));
}

module.exports = toOrderedJSON;
