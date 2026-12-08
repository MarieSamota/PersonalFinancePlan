import { monthFromIndex, monthGenitive, monthIndex, monthKey, monthShort, monthTitle, plural, today } from "../../format";

const PREPOSITIONAL = ["январе", "феврале", "марте", "апреле", "мае", "июне", "июле", "августе", "сентябре", "октябре", "ноябре", "декабре"];

export const PERIODS = [
  { value: 1, label: "Каждый месяц" },
  { value: 2, label: "2 месяца" },
  { value: 3, label: "3 месяца" },
  { value: 6, label: "6 месяцев" },
  { value: 12, label: "12 месяцев" },
];

function split(key) {
  const [y, m] = key.split("-").map(Number);
  return { y, m: m - 1 };
}

function addMonths(key, count) {
  return monthFromIndex(monthIndex(key) + count);
}

export function currentMonth() {
  return monthKey(today());
}

function nominative(key) {
  const { y, m } = split(key);
  return monthTitle(y, m).toLowerCase();
}

function genitive(key) {
  const { y, m } = split(key);
  return `${monthGenitive(m)} ${y}`;
}

function prepositional(key) {
  const { y, m } = split(key);
  return `${PREPOSITIONAL[m]} ${y}`;
}

function range(from, to) {
  return `${monthShort(split(from).m)}\u00a0– ${monthShort(split(to).m)}`;
}

function months(n) {
  return `${n} ${plural(n, "месяц", "месяца", "месяцев")}`;
}

export function periodLabel({ isRecurring, periodMonths: n, startMonth, period, status }) {
  const from = period?.from ?? startMonth;
  const to = period?.to ?? addMonths(startMonth, n - 1);
  if (isRecurring) {
    const base = n === 1 ? "Каждый месяц" : `Раз в ${months(n)}`;
    if (status === "upcoming") return `${base} с ${genitive(startMonth)}`;
    return n === 1 ? base : `${base}: ${range(from, to)}`;
  }
  return n === 1 ? `Только ${nominative(from)}` : `С ${genitive(from)} по ${nominative(to)}`;
}

export function periodExplain({ isRecurring, periodMonths: n, startMonth }, teamTitle) {
  let text;
  if (isRecurring && n === 1) {
    text = `Бюджет действует каждый месяц, начиная с ${genitive(startMonth)}. Потраченное считается заново с начала каждого месяца.`;
  } else if (isRecurring) {
    const next = addMonths(startMonth, n);
    text = `Бюджет действует каждые ${months(n)}, начиная с ${genitive(startMonth)}. Потраченное считается заново с начала каждого периода: ${range(startMonth, addMonths(startMonth, n - 1))}, ${range(next, addMonths(next, n - 1))}…`;
  } else if (n === 1) {
    text = `Бюджет действует только в ${prepositional(startMonth)}.`;
  } else {
    text = `Бюджет действует с ${genitive(startMonth)} по ${nominative(addMonths(startMonth, n - 1))}.`;
  }
  return teamTitle ? `${text} Бюджет увидят все участники команды «${teamTitle}».` : text;
}
