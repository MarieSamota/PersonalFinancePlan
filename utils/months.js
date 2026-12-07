const { today } = require("./dates");

function monthIndex(month) {
  const [year, number] = month.split("-").map(Number);
  return year * 12 + number - 1;
}

function monthKey(index) {
  const year = Math.floor(index / 12);
  return `${year}-${String((index % 12) + 1).padStart(2, "0")}`;
}

function currentMonth() {
  return today().slice(0, 7);
}

function monthDates(from, to) {
  return { start: `${from}-01`, end: `${monthKey(monthIndex(to) + 1)}-01` };
}

function budgetRange({ startMonth, periodMonths, isRecurring }) {
  const start = monthIndex(startMonth);
  return { start, end: isRecurring ? Infinity : start + periodMonths - 1 };
}

function rangesOverlap(a, b) {
  return a.start <= b.end && b.start <= a.end;
}

function budgetPeriod(budget, month) {
  const now = monthIndex(month);
  const start = monthIndex(budget.startMonth);
  const size = budget.periodMonths;
  let from = start;
  let status = "active";
  if (now < start) {
    status = "upcoming";
  } else if (budget.isRecurring) {
    from = start + Math.floor((now - start) / size) * size;
  } else if (now > start + size - 1) {
    status = "ended";
  }
  return { status, from: monthKey(from), to: monthKey(from + size - 1) };
}

module.exports = {
  monthIndex,
  monthKey,
  currentMonth,
  monthDates,
  budgetRange,
  rangesOverlap,
  budgetPeriod,
};
