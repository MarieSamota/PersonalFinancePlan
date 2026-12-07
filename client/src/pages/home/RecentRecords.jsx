import { Link } from "react-router-dom";
import { formatDay, formatDayShort } from "../../format";
import { Dot } from "../../ui/Dot";
import { Money } from "../../ui/Money";
import { EmptyState } from "../../ui/States";
import { categoryColor } from "../../ui/colors";

function groupByDay(items, day) {
  const recent = items
    .filter((item) => item.date <= day)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    .slice(0, 7);
  const groups = [];
  for (const item of recent) {
    const last = groups.at(-1);
    if (last?.date === item.date) last.items.push(item);
    else groups.push({ date: item.date, items: [item] });
  }
  return groups;
}

function dayLabel(date, day) {
  if (date === day) return `Сегодня, ${formatDayShort(date)}`;
  return date.slice(0, 4) === day.slice(0, 4) ? formatDayShort(date) : formatDay(date);
}

export function RecentRecords({ items, day }) {
  const groups = groupByDay(items, day);

  return (
    <section className="card home-records">
      <div className="card-head home-head">
        <h2 className="card-title">Последние записи</h2>
        <Link className="card-link home-link" to="/history">
          Вся история
        </Link>
      </div>
      {groups.length === 0 && <EmptyState title="Записей пока нет" />}
      {groups.map((group) => (
        <div key={group.date} className="home-records-day">
          <h3 className="section-label">{dayLabel(group.date, day)}</h3>
          <ul className="home-records-list">
            {group.items.map((item) => {
              const income = item.type === "income";
              const amount = Number(item.amount);
              const title = item.description || item.category;
              const showCategory = title !== item.category;
              return (
                <li key={item.id} className="home-record">
                  <Dot color={categoryColor(item.category)} />
                  <div className="home-record-text">
                    <p className="home-record-title">{title}</p>
                    {(showCategory || item.isRecurring) && (
                      <p className="home-record-meta">
                        {showCategory && <span>{item.category}</span>}
                        {item.isRecurring && <span className="tag">каждый месяц</span>}
                      </p>
                    )}
                  </div>
                  <Money
                    className={`home-record-sum${income ? " home-record-income" : ""}`}
                    value={income ? amount : -amount}
                    sign
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
