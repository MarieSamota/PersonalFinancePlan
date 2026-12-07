import { monthFromIndex, monthShort, monthTitle } from "../../format";

export const LENGTHS = [
  { value: "month", label: "Месяц", size: 1, caption: "за месяц" },
  { value: "quarter", label: "Квартал", size: 3, caption: "за квартал" },
  { value: "half", label: "Полгода", size: 6, caption: "за полгода" },
  { value: "year", label: "Год", size: 12, caption: "за год" },
];

function monthAt(index) {
  const year = Math.floor(index / 12);
  const month = index % 12;
  return { year, month, key: monthFromIndex(index) };
}

export function getPeriod(length, shift, now) {
  const { size, caption } = LENGTHS.find((item) => item.value === length);
  const end =
    length === "year"
      ? (now.getFullYear() - shift) * 12 + 11
      : now.getFullYear() * 12 + now.getMonth() - shift * size;
  const first = monthAt(end - size + 1);
  const last = monthAt(end);
  let label = `${monthShort(first.month)} – ${monthShort(last.month)} ${last.year}`;
  if (first.year !== last.year) label = `${monthShort(first.month)} ${first.year} – ${monthShort(last.month)} ${last.year}`;
  if (length === "month") label = monthTitle(last.year, last.month);
  if (length === "year") label = String(last.year);
  return {
    from: first.key,
    to: last.key,
    label,
    caption: length === "year" ? `за ${last.year} год` : caption,
  };
}

export function percent(value, total) {
  const result = Math.round((value / total) * 100);
  if (result === 0 && value > 0) return "<1%";
  return `${result < 0 ? "−" : ""}${Math.abs(result)}%`;
}
