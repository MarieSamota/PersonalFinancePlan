function escapeLike(text) {
  return text.replace(/[\\%_]/g, "\\$&");
}

function buildOrder(sort, order) {
  const direction = order.toUpperCase();
  if (sort === "id") {
    return [["id", direction]];
  }
  return [
    [sort, direction],
    ["id", direction],
  ];
}

module.exports = { escapeLike, buildOrder };
