import { formatNumber } from "../format";
import { Rub } from "./Rub";

export function Money({ value, sign = false, approx = false, currency = true, className = "" }) {
  const number = Number(value);
  let prefix = "";
  if (approx) prefix = "≈ ";
  else if (sign && number > 0) prefix = "+";
  else if (number < 0) prefix = "−";
  const text = approx
    ? Math.round(Math.abs(number)).toLocaleString("ru-RU")
    : formatNumber(Math.abs(number));
  const long = Math.abs(number) >= 1000000 ? " money-long" : "";
  return (
    <span className={`money${long} ${className}`.trim()}>
      {prefix}
      {text}
      {currency && <Rub />}
      {currency && <span className="visually-hidden"> руб.</span>}
    </span>
  );
}
