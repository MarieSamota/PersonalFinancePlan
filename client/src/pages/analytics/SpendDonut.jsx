import { accentVar, categoryColor } from "../../ui/colors";
import { Dot } from "../../ui/Dot";
import { Money } from "../../ui/Money";
import { EmptyState } from "../../ui/States";
import { percent } from "./period";

const RADIUS = 88;
const CIRCLE = 2 * Math.PI * RADIUS;

export function SpendDonut({ categories, total, caption }) {
  const arcs = categories.reduce((list, part) => {
    const start = list.length ? list[list.length - 1].end : 0;
    return [...list, { ...part, start, end: start + (part.amount / total) * CIRCLE }];
  }, []);
  const label = `Расходы ${caption} по категориям: ${categories
    .map((part) => `${part.category} ${percent(part.amount, total)}`)
    .join(", ")}`;

  return (
    <section className="card an-donut-card">
      <h2 className="card-title">Куда уходят деньги</h2>
      {total > 0 ? (
        <>
          <div className="an-donut">
            <svg width="240" height="240" viewBox="0 0 240 240" role="img" aria-label={label}>
              {arcs.map((arc) => (
                <circle
                  key={arc.category}
                  cx="120"
                  cy="120"
                  r={RADIUS}
                  transform="rotate(-90 120 120)"
                  fill="none"
                  stroke={accentVar(categoryColor(arc.category))}
                  strokeWidth="30"
                  strokeDasharray={`${Math.max(0, arc.end - arc.start - 3)} ${CIRCLE}`}
                  strokeDashoffset={-arc.start}
                />
              ))}
            </svg>
            <div className="an-donut-center">
              <span className="an-donut-caption">{caption}</span>
              <Money value={total} className="an-donut-total" />
            </div>
          </div>
          <ul className="an-parts">
            {categories.map((part) => (
              <li key={part.category} className="an-part">
                <Dot color={categoryColor(part.category)} />
                <span className="an-part-name">{part.category}</span>
                <Money value={part.amount} currency={false} className="an-part-sum" />
                <span className="an-part-pct muted">{percent(part.amount, total)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState title="Расходов за этот период нет" />
      )}
    </section>
  );
}
