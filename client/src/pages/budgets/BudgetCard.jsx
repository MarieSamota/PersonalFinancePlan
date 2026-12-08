import { Icon } from "../../ui/Icon";
import { Money } from "../../ui/Money";
import { Progress } from "../../ui/Progress";
import { accentVar, categoryColor, tileVar } from "../../ui/colors";
import { periodLabel } from "./period";
import { personColor, personName } from "../../ui/people";

export function BudgetCard({ budget, userId, onEdit }) {
  const color = categoryColor(budget.category);
  const pct = budget.limitAmount > 0 ? Math.floor((budget.spent / budget.limitAmount) * 100) : 0;

  return (
    <section className="tile bud-card" style={{ background: tileVar(color), "--bud-accent": accentVar(color) }}>
      <div className="bud-card-head">
        <h3 className="bud-card-name">{budget.category}</h3>
        {onEdit && (
          <button
            type="button"
            className="icon-btn"
            aria-label={`Изменить бюджет «${budget.category}»`}
            title="Изменить"
            onClick={() => onEdit(budget)}
          >
            <Icon name="pen" size={18} stroke={2.4} />
          </button>
        )}
      </div>
      <div className="bud-period">
        <Icon name={budget.isRecurring ? "repeat" : "calendar"} size={16} stroke={2.2} />
        <span>{periodLabel(budget)}</span>
      </div>
      {budget.over ? (
        <span className="badge bud-over">
          Превышен на <Money value={budget.spent - budget.limitAmount} />
        </span>
      ) : (
        <div className="bud-left">
          <Money value={budget.remaining} /> <span className="bud-left-note">осталось</span>
        </div>
      )}
      <div className="bud-progress">
        <Progress value={pct} height={14} over={budget.over} label={`Потрачено ${pct}% бюджета`} />
      </div>
      <div className="bud-foot">
        <span>
          <Money value={budget.spent} /> из <Money value={budget.limitAmount} />
        </span>
        <span>{pct}%</span>
      </div>
      {budget.teamId && (
        <div className="bud-who">
          <span className="bud-who-title">Кто сколько потратил</span>
          {budget.byMember.length === 0 && <span className="bud-who-empty">Расходов за период нет</span>}
          {budget.byMember.map((m) => (
            <div key={m.userId} className="bud-who-row">
              <span className="bud-avatar" style={{ background: personColor(m.email) }} aria-hidden="true">
                {m.email[0].toUpperCase()}
              </span>
              <span className="bud-who-name" title={m.email}>
                {personName(m.email)}
                {m.userId === userId && " (вы)"}
              </span>
              <Money value={m.spent} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
