const MONTHS = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const MONTHS_SHORT = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const MAX_AMOUNT = 9999999999.99;
const DAY_PARTS = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Minsk",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatNumber(value) {
  return Number(value).toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function parseDay(value) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function toDay(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function dayOf(value) {
  const parts = Object.fromEntries(DAY_PARTS.formatToParts(new Date(value)).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function today() {
  return dayOf(Date.now());
}

export function daysLeftInMonth(day) {
  const date = parseDay(day);
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate() - date.getDate() + 1;
}

export function formatDay(value) {
  const date = parseDay(value);
  return `${date.getDate()} ${MONTHS_GEN[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDayShort(value) {
  const date = parseDay(value);
  return `${date.getDate()} ${MONTHS_GEN[date.getMonth()]}`;
}

export function monthTitle(year, month) {
  const name = MONTHS[month];
  return `${name[0].toUpperCase()}${name.slice(1)} ${year}`;
}

export function monthShort(month) {
  return MONTHS_SHORT[month];
}

export function monthGenitive(month) {
  return MONTHS_GEN[month];
}

export function monthKey(value) {
  return value.slice(0, 7);
}

export function monthIndex(value) {
  const [year, month] = value.split("-").map(Number);
  return year * 12 + month - 1;
}

export function monthFromIndex(index) {
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

export function nextMonthDay(value) {
  const date = parseDay(value);
  const last = new Date(date.getFullYear(), date.getMonth() + 2, 0).getDate();
  return toDay(new Date(date.getFullYear(), date.getMonth() + 1, Math.min(date.getDate(), last)));
}

export function formatTime(value) {
  return new Date(value).toLocaleTimeString("ru-RU", {
    timeZone: "Europe/Minsk",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function signedAmount(record) {
  return record.type === "income" ? Number(record.amount) : -Number(record.amount);
}

export function parseAmount(text) {
  const value = text.replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  return Number(value);
}

export function amountError(text) {
  if (!text.trim()) return "Укажите сумму";
  const value = parseAmount(text);
  if (value === null) return "Введите сумму числом, до 2 знаков после запятой";
  if (value <= 0) return "Укажите сумму больше нуля";
  if (value > MAX_AMOUNT) return "Слишком большая сумма";
  return null;
}

export function plural(n, one, few, many) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
