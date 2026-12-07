import { COLORS, accentVar } from "./colors";

export function personName(email) {
  const name = email.split("@")[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function personColor(email) {
  let hash = 0;
  for (const char of email) hash = (hash * 33 + char.codePointAt(0)) % 9973;
  return accentVar(COLORS[hash % COLORS.length]);
}
