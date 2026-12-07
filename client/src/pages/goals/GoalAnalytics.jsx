import { useState } from "react";
import { formatDay, formatNumber } from "../../format";
import { Icon } from "../../ui/Icon";
import { Money } from "../../ui/Money";
import { Segmented } from "../../ui/Segmented";
import { tileVar } from "../../ui/colors";
import { PERIODS, chartBars, goalText, goalVars } from "./goalMath";

function Stat({ color, label, value, note }) {
  return (
    <div className="gl-stat" style={{ background: tileVar(color) }}>
      <span className="gl-stat-label">{label}</span>
      <span className="gl-stat-value">{value}</span>
      {note && <span className="gl-stat-note">{note}</span>}
    </div>
  );
}

export function GoalAnalytics({ goal, facts }) {
  const [period, setPeriod] = useState("half");
  const [shift, setShift] = useState(0);
  const chart = chartBars(goal, facts, period, shift);
  const text = goalText(goal);
  const debt = goal.kind === "debt";
  const max = Math.max(...chart.bars.map((b) => b.value), 1);
  const until = goal.deadline ? `до ${formatDay(goal.deadline)}` : "срок не задан";
  const hasPlan = chart.bars.some((b) => b.plan);
  const hasValues = chart.bars.some((b) => b.value > 0);
  const chartLabel = chart.bars
    .map((b) => `${b.label}: ${b.plan ? "нужно около " + Math.round(b.value) : formatNumber(b.value)}`)
    .join(", ");

  function changePeriod(value) {
    setPeriod(value);
    setShift(0);
  }

  return (
    <section className="card gl-analytics" style={goalVars(goal)}>
      <h2 className="card-title">Аналитика цели</h2>
      <div className="gl-stats">
        <Stat
          color="sand"
          label={text.left}
          value={<Money value={facts.left} />}
          note={goal.status === "reached" ? facts.needText.toLowerCase() : until}
        />
        <Stat
          color="sage"
          label={debt ? "Вносится в среднем" : "Откладывается в среднем"}
          value={
            facts.average === null ? (
              <span className="gl-stat-text">{debt ? "Платежей пока нет" : "Пополнений пока нет"}</span>
            ) : (
              <Money value={facts.average} approx />
            )
          }
          note={facts.average === null ? null : "в месяц"}
        />
        <Stat
          color="fog"
          label={text.need}
          value={
            facts.need === null ? (
              <span className="gl-stat-text">{facts.needText}</span>
            ) : (
              <Money value={facts.need} approx />
            )
          }
          note={facts.need === null ? null : until}
        />
      </div>

      <div className="gl-chart">
        <h3 className="gl-chart-title">{text.payments} по месяцам</h3>
        <div className="gl-chart-controls">
          <Segmented options={PERIODS} value={period} onChange={changePeriod} label="Длина периода" />
          <div className="gl-arrows">
            <button
              type="button"
              aria-label="Предыдущий период"
              aria-disabled={!chart.canPrev}
              onClick={() => chart.canPrev && setShift(shift - 1)}
            >
              <Icon name="arrow-left" size={16} stroke={2.6} />
            </button>
            <span aria-live="polite">{chart.title}</span>
            <button
              type="button"
              aria-label="Следующий период"
              aria-disabled={!chart.canNext}
              onClick={() => chart.canNext && setShift(shift + 1)}
            >
              <Icon name="arrow-right" size={16} stroke={2.6} />
            </button>
          </div>
        </div>
        <div className="gl-legend" aria-hidden="true">
          <span>
            <span className="gl-legend-fact" />
            {debt ? "внесено" : "пополнено"}
          </span>
          {hasPlan && (
            <span>
              <span className="gl-legend-plan" />
              {chart.size === 1 ? text.need.toLowerCase() : "нужно внести"}
            </span>
          )}
        </div>
        <div className="gl-bars" role="img" aria-label={`${text.payments}: ${chartLabel}`}>
          {!hasValues && (
            <p className="gl-chart-empty">За этот период {debt ? "платежей" : "пополнений"} нет</p>
          )}
          {hasValues &&
            chart.bars.map((bar) => (
              <div key={bar.key} className={`gl-bar-col${bar.now ? " now" : ""}`}>
                {bar.value > 0 && (
                  <span className="gl-bar-value">
                    <Money value={bar.value} approx={bar.plan} currency={false} />
                  </span>
                )}
                <div
                  className={bar.plan ? "gl-bar plan" : "gl-bar"}
                  style={{ height: `${(bar.value / max) * 82}%` }}
                />
              </div>
            ))}
        </div>
        <div className="gl-bar-labels" aria-hidden="true">
          {chart.bars.map((bar) => (
            <span key={bar.key} className={bar.now ? "now" : undefined}>
              {bar.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
