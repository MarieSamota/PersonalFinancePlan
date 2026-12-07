export function formatNumber(value) {
  return Number(value).toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatAmount(value) {
  return `${formatNumber(value)} Br`;
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString("ru-RU");
}

export function formatDay(value) {
  return value.split("-").reverse().join(".");
}

export function formatTime(value) {
  return new Date(value).toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });
}
