import { formatDay, formatDayShort, monthIndex, monthShort, today } from "../../format";
import { accentVar, goalColor, tileVar } from "../../ui/colors";

export const PERIODS = [
  { value: "half", label: "Полгода" },
  { value: "year", label: "Год" },
  { value: "all", label: "Весь срок" },
];

function monthName(index) {
  return `${monthShort(index % 12)} ${Math.floor(index / 12)}`;
}

export function dayLabel(day) {
  return day.slice(0, 4) === today().slice(0, 4) ? formatDayShort(day) : formatDay(day);
}

export function monthsUntil(deadline) {
  const now = today();
  if (!deadline || deadline < now) return null;
  const extra = Number(deadline.slice(8)) > 1 ? 1 : 0;
  return Math.max(1, monthIndex(deadline) - monthIndex(now) + extra);
}

export function goalFacts(goal) {
  const now = today();
  const current = monthIndex(now);
  const left = Math.max(0, goal.targetAmount - goal.savedAmount);
  const first = goal.contributions.reduce((min, c) => Math.min(min, monthIndex(c.date)), current);
  const average = goal.contributions.length ? goal.savedAmount / (current - first + 1) : null;
  let months = null;
  let needText = null;
  if (goal.status === "reached") needText = goal.kind === "debt" ? "Долг погашен" : "Цель достигнута";
  else if (!goal.deadline) needText = "Срок не задан";
  else if (goal.deadline < now) needText = "Срок прошёл";
  else months = monthsUntil(goal.deadline);
  return { current, left, first, average, months, need: months ? left / months : null, needText };
}

export function chartBars(goal, facts, period, shift) {
  const sums = new Map();
  for (const c of goal.contributions) {
    const key = monthIndex(c.date);
    sums.set(key, (sums.get(key) ?? 0) + c.amount);
  }
  const begin = Math.min(facts.first, monthIndex(goal.createdAt.slice(0, 10)));
  const planEnd = facts.months ? facts.current + facts.months - 1 : facts.current;
  let size = period === "year" ? 2 : 1;
  let start = facts.current - 3 * size + shift * 6 * size;
  if (period === "all") {
    size = Math.ceil((planEnd - begin + 1) / 6);
    start = planEnd - 6 * size + 1;
  }
  const end = start + 6 * size - 1;
  const bars = [];
  for (let i = 0; i < 6; i += 1) {
    const from = start + i * size;
    const to = from + size - 1;
    let fact = 0;
    let plan = 0;
    for (let m = from; m <= to; m += 1) {
      fact += sums.get(m) ?? 0;
      if (facts.need && m >= facts.current && m <= planEnd) plan += facts.need;
    }
    const isPlan = fact === 0 && from >= facts.current && plan > 0;
    bars.push({
      key: from,
      label: size === 1 ? monthShort(from % 12) : `${monthShort(from % 12)}–${monthShort(to % 12)}`,
      value: isPlan ? plan : fact,
      plan: isPlan,
      now: from <= facts.current && facts.current <= to,
    });
  }
  return {
    bars,
    size,
    title: `${monthName(start)} – ${monthName(end)}`,
    canPrev: period !== "all" && start > begin,
    canNext: period !== "all" && end < planEnd,
  };
}

export function goalVars(goal) {
  const color = goalColor(goal);
  return { "--goal-tile": tileVar(color), "--goal-accent": accentVar(color) };
}

export function goalText(goal) {
  const debt = goal.kind === "debt";
  return {
    left: debt ? "Осталось погасить" : goal.isShared ? "Осталось собрать" : "Осталось накопить",
    need: debt ? "Платёж в месяц" : "Нужно в месяц",
    pay: debt ? "Внести платёж" : "Пополнить",
    payments: debt ? "Платежи" : "Пополнения",
    payment: debt ? "Платёж" : "Пополнение",
  };
}

export function goalStatus(goal) {
  const percent = Math.floor(goal.progress);
  if (goal.kind === "debt") return goal.status === "reached" ? "погашено" : `погашено ${percent}%`;
  return goal.status === "reached" ? "достигнута" : `${percent}%`;
}
