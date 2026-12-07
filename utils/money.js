function round(value) {
  return Math.round(value * 100) / 100;
}

function formatAmount(amount) {
  return amount.toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

module.exports = { round, formatAmount };
