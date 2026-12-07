import { formatNumber, monthShort } from "../../format";
import { Dot } from "../../ui/Dot";
import { Money } from "../../ui/Money";

const monthName = (month) => monthShort(Number(month.slice(5)) - 1);

export function IncomeChart({ months }) {
  const max = Math.max(...months.map((row) => Math.max(row.income, row.expense)), 1);
  const dense = months.length > 6 ? " an-dense" : "";
  const summary = months
    .map((row) => `${monthName(row.month)}: доходы ${formatNumber(row.income)}, расходы ${formatNumber(row.expense)}`)
    .join("; ");

  return (
    <section className="card an-chart">
      <div className="card-head an-chart-head">
        <h2 className="card-title">Доходы и расходы</h2>
        <div className="an-legend">
          <span>
            <Dot color="sage" />
            доходы
          </span>
          <span>
            <Dot color="fog" />
            расходы
          </span>
        </div>
      </div>
      <div className={`an-bars${dense}`} role="img" aria-label={summary}>
        {months.map((row) => (
          <div key={row.month} className="an-pair">
            <div className="an-bar an-bar-income" style={{ height: `${(row.income / max) * 100}%` }} />
            <div className="an-bar an-bar-expense" style={{ height: `${(row.expense / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className={`an-labels${dense}`}>
        {months.map((row) => (
          <div key={row.month} className="an-label">
            <div className="an-label-name">{monthName(row.month)}</div>
            <div className="an-label-net">
              {row.count ? <Money value={row.income - row.expense} sign currency={false} /> : "—"}
            </div>
          </div>
        ))}
      </div>
      <p className="caption muted an-chart-note">Под месяцем: сколько осталось после всех трат</p>
    </section>
  );
}
