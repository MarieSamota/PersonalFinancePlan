import { useEffect, useState } from "react";
import { fetchAnalytics, getErrorMessage } from "../api";
import { parseDay, today } from "../format";
import { tileVar } from "../ui/colors";
import { Icon } from "../ui/Icon";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/PageHead";
import { Segmented } from "../ui/Segmented";
import { EmptyState, ErrorState, Skeleton } from "../ui/States";
import { IncomeChart } from "./analytics/IncomeChart";
import { LENGTHS, getPeriod, percent } from "./analytics/period";
import { SpendDonut } from "./analytics/SpendDonut";
import "./analytics/analytics.css";

function Tile({ color, title, value, note }) {
  return (
    <div className="tile an-tile" style={{ background: tileVar(color) }}>
      <p className="an-tile-title">{title}</p>
      <p className="an-tile-value">{value}</p>
      <p className="an-tile-note">{note}</p>
    </div>
  );
}

export function AnalyticsPage() {
  const [result, setResult] = useState({ data: null, error: "" });
  const [attempt, setAttempt] = useState(0);
  const [length, setLength] = useState("half");
  const [shift, setShift] = useState(0);

  const period = getPeriod(length, shift, parseDay(today()));
  const single = length === "month";
  const { from, to } = period;

  useEffect(() => {
    const controller = new AbortController();
    fetchAnalytics(from, to, controller.signal)
      .then((response) => setResult({ data: response.data, error: "" }))
      .catch((err) => {
        if (!controller.signal.aborted) {
          setResult({ data: null, error: getErrorMessage(err) });
        }
      });
    return () => controller.abort();
  }, [from, to, attempt]);

  const retry = () => {
    setResult({ data: null, error: "" });
    setAttempt((value) => value + 1);
  };

  const changeLength = (value) => {
    setLength(value);
    setShift(0);
  };

  const data = result.data;
  let content;
  if (result.error) {
    content = (
      <div className="card">
        <ErrorState text={result.error} onRetry={retry} />
      </div>
    );
  } else if (!data) {
    content = (
      <>
        <div className="an-tiles">
          {[1, 2, 3, 4].map((key) => (
            <Skeleton key={key} height={128} />
          ))}
        </div>
        <div className="an-row">
          <Skeleton height={460} style={{ flex: "7 1 540px" }} />
          <Skeleton height={460} style={{ flex: "4 1 340px" }} />
        </div>
      </>
    );
  } else {
    const top = data.categories[0];
    content =
      data.activeMonths === 0 ? (
        <div className="card">
          <EmptyState title="За этот период записей нет" />
        </div>
      ) : (
        <>
          <div className="an-tiles">
            <Tile
              color="sage"
              title={single ? "Доход" : "Доход в среднем"}
              value={<Money value={data.income / data.activeMonths} />}
              note={single ? "за месяц" : "в месяц"}
            />
            <Tile
              color="fog"
              title={single ? "Расход" : "Расход в среднем"}
              value={<Money value={data.expense / data.activeMonths} />}
              note={single ? "за месяц" : "в месяц"}
            />
            <Tile
              color="moss"
              title="Остаётся от дохода"
              value={data.income > 0 ? percent(data.income - data.expense, data.income) : "—"}
              note={data.income > 0 ? `${single ? "" : "в среднем "}${period.caption}` : "доходов нет"}
            />
            <Tile
              color="stone"
              title="Главная статья"
              value={top ? top.category : "—"}
              note={top ? `${percent(top.amount, data.expense)} всех трат` : "расходов нет"}
            />
          </div>
          <div className="an-row">
            <IncomeChart months={data.months} />
            <SpendDonut categories={data.categories} total={data.expense} caption={period.caption} />
          </div>
        </>
      );
  }

  return (
    <>
      <PageHead title="Аналитика" subtitle="Доходы и расходы за выбранный период">
        <div className="an-controls">
          <Segmented label="Длина периода" options={LENGTHS} value={length} onChange={changeLength} />
          <div className="an-nav">
            <button
              type="button"
              className="icon-btn an-arrow"
              aria-label="Предыдущий период"
              onClick={() => setShift(shift + 1)}
            >
              <Icon name="arrow-left" size={18} stroke={2.6} />
            </button>
            <span className="an-period" aria-live="polite">
              {period.label}
            </span>
            <button
              type="button"
              className="icon-btn an-arrow"
              aria-label="Следующий период"
              aria-disabled={shift === 0}
              onClick={() => shift > 0 && setShift(shift - 1)}
            >
              <Icon name="arrow-right" size={18} stroke={2.6} />
            </button>
          </div>
        </div>
      </PageHead>
      {content}
    </>
  );
}
