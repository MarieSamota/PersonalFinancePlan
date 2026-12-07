import { Link } from "react-router-dom";
import { formatDayShort, nextMonthDay, parseDay, toDay } from "../../format";
import { Dot } from "../../ui/Dot";
import { Money } from "../../ui/Money";
import { EmptyState } from "../../ui/States";
import { categoryColor } from "../../ui/colors";

const HORIZON_DAYS = 30;

function upcoming(items, day) {
  const date = parseDay(day);
  const until = toDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + HORIZON_DAYS));
  const latest = new Map();
  for (const item of items) {
    const key = `${item.type}\n${item.description || item.category}`;
    const seen = latest.get(key);
    if (!seen || item.date > seen.date || (item.date === seen.date && item.id > seen.id)) {
      latest.set(key, item);
    }
  }
  return [...latest.values()]
    .filter((item) => item.type === "expense" && item.isRecurring)
    .map((item) => ({ ...item, next: nextMonthDay(item.date) }))
    .filter((item) => item.next >= day && item.next <= until)
    .sort((a, b) => a.next.localeCompare(b.next) || a.id - b.id);
}

export function UpcomingCard({ items, day }) {
  const list = upcoming(items, day);
  const total = list.reduce((sum, item) => sum + Number(item.amount), 0);

  return (
    <section className="card home-upcoming">
      <div className="card-head home-head">
        <h2 className="card-title">Скоро спишется</h2>
        <Link className="card-link home-link" to="/history">
          Регулярные
        </Link>
      </div>
      {list.length === 0 && <EmptyState title="В ближайший месяц списаний нет" />}
      {list.length > 0 && (
        <>
          <ul className="home-upcoming-list">
            {list.map((item) => (
              <li key={item.id} className="home-upcoming-item">
                <Dot color={categoryColor(item.category)} />
                <span className="home-upcoming-text">
                  <span className="home-upcoming-title">{item.description || item.category}</span>
                  <span className="home-upcoming-date">{formatDayShort(item.next)}</span>
                </span>
                <Money value={-Number(item.amount)} currency={false} className="home-upcoming-sum" />
              </li>
            ))}
          </ul>
          <div className="home-upcoming-total">
            <span>Всего до {formatDayShort(list.at(-1).next)}</span>
            <Money value={-total} />
          </div>
        </>
      )}
    </section>
  );
}
