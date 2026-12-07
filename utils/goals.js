const { formatAmount } = require("./money");

const GOAL_KINDS = ["save", "debt"];
const GOAL_COLORS = ["fog", "sage", "moss", "sand", "stone", "rose", "lilac", "clay"];

function contributionEventText(amount) {
  return `Пополнение на ${formatAmount(amount)}`;
}

function purchaseEventText(title, amount) {
  return `Куплено «${title}» за ${formatAmount(amount)}`;
}

module.exports = {
  GOAL_KINDS,
  GOAL_COLORS,
  contributionEventText,
  purchaseEventText,
};
