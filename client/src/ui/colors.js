export const COLORS = ["fog", "sage", "moss", "sand", "stone", "rose", "lilac", "clay"];

export const COLOR_NAMES = {
  fog: "Туман",
  sage: "Шалфей",
  moss: "Мох",
  sand: "Песок",
  stone: "Камень",
  rose: "Роза",
  lilac: "Сирень",
  clay: "Глина",
};

const CATEGORY_COLORS = {
  Продукты: "moss",
  Транспорт: "sand",
  Кафе: "fog",
  Развлечения: "lilac",
  Связь: "stone",
  Здоровье: "rose",
  Жильё: "clay",
  Доход: "sage",
  Зарплата: "sage",
  Стипендия: "sage",
};

function hashColor(text) {
  let hash = 0;
  for (const char of String(text)) {
    hash = (hash * 31 + char.codePointAt(0)) >>> 0;
  }
  return COLORS[hash % COLORS.length];
}

export function categoryColor(category) {
  return CATEGORY_COLORS[category] ?? hashColor(category);
}

export function goalColor(goal) {
  return goal.color ?? COLORS[(goal.id ?? 0) % COLORS.length];
}

export function teamColor(teamId) {
  return COLORS[teamId % COLORS.length];
}

export function tileVar(color) {
  return `var(--tile-${color})`;
}

export function accentVar(color) {
  return `var(--accent-${color})`;
}
