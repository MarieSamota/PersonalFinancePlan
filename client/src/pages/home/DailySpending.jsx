import { Link } from "react-router-dom";
import { formatDayShort, formatNumber, parseDay } from "../../format";
import { Money } from "../../ui/Money";

export function DailySpending({ items, day }) {
  const count = parseDay(day).getDate();
  const prefix = day.slice(0, 8);
  const sums = Array(count).fill(0);
  for (const item of items) {
    const date = Number(item.date.slice(8));
    if (item.type === "expense" && item.date.startsWith(prefix) && date <= count) {
      sums[date - 1] += Number(item.amount);
    }
  }
  const total = sums.reduce((a, b) => a + b, 0);
  const max = Math.max(...sums);

  return (
    <section className="card home-days">
      <div className="card-head home-head">
        <h2 className="card-title">Расходы по дням</h2>
        <Link className="card-link home-link" to="/analytics">
          Аналитика
        </Link>
      </div>
      <p className="home-days-average">
        в среднем <Money value={total / count} /> в день
      </p>
      <div className="home-bars">
        {sums.map((sum, index) => {
          const share = max > 0 ? sum / max : 0;
          const date = `${prefix}${String(index + 1).padStart(2, "0")}`;
          return (
            <div key={date} className="home-bar-col" title={`${formatDayShort(date)}: ${formatNumber(sum)}`}>
              <span style={{ flexGrow: 1 - share }} />
              <span
                className={`home-bar${index === count - 1 ? " home-bar-today" : ""}`}
                style={{ flexGrow: share }}
              />
            </div>
          );
        })}
      </div>
      <div className="home-days-axis">
        <span>{formatDayShort(`${prefix}01`)}</span>
        <span>сегодня</span>
      </div>
    </section>
  );
}
