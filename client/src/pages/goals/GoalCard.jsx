import { useState } from "react";
import { addGoalTag, deleteGoalTag, getErrorMessage } from "../../api";
import { formatDay, plural } from "../../format";
import { Icon } from "../../ui/Icon";
import { Money } from "../../ui/Money";
import { Progress } from "../../ui/Progress";
import { personName } from "../../ui/people";
import { dayLabel, goalText, goalVars } from "./goalMath";

export function Tags({ goal, onChange, onTagClick, activeTag }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(null);

  function showError(err) {
    setError(getErrorMessage(err));
  }

  function handleAdd(e) {
    e.preventDefault();
    const tag = value.trim().replace(/^#+/, "").trim().toLowerCase();
    if (!tag) return;
    if ([...tag].length > 50) {
      setError("Тег – не длиннее 50 символов");
      return;
    }
    setError(null);
    addGoalTag(goal.id, tag)
      .then((res) => {
        setValue("");
        onChange(res.data);
      })
      .catch(showError);
  }

  function handleRemove(tag) {
    setError(null);
    deleteGoalTag(goal.id, tag)
      .then((res) => onChange(res.data))
      .catch(showError);
  }

  return (
    <div className="gl-tags">
      <div className="gl-tag-list">
        {goal.tags.map((tag) => (
          <span key={tag} className={activeTag === tag ? "gl-tag active" : "gl-tag"}>
            {onTagClick ? (
              <button
                type="button"
                className="gl-tag-filter"
                aria-pressed={activeTag === tag}
                onClick={() => onTagClick(tag)}
              >
                #{tag}
              </button>
            ) : (
              <>#{tag}</>
            )}
            <button type="button" aria-label={`Удалить тег ${tag}`} onClick={() => handleRemove(tag)}>
              <Icon name="close" size={12} stroke={3} />
            </button>
          </span>
        ))}
        <form className="gl-tag-form" onSubmit={handleAdd}>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="добавить тег"
            aria-label="Новый тег"
            maxLength={50}
          />
          <button type="submit" aria-label="Добавить тег">
            <Icon name="plus" size={14} stroke={3} />
          </button>
        </form>
      </div>
      {error && <span className="form-error">{error}</span>}
    </div>
  );
}

function NeedValue({ facts }) {
  if (facts.need === null) return facts.needText;
  return <Money value={facts.need} approx />;
}

export function GoalCard({ goal, facts, onEdit, onContribute, onTagsChange, onTagClick, activeTag }) {
  const text = goalText(goal);
  return (
    <section className="tile gl-card" style={goalVars(goal)}>
      <div className="gl-card-head">
        <div>
          <h2 className="gl-card-title">{goal.title}</h2>
          <p className="gl-card-sub">
            {goal.kind === "debt" ? "Личная цель, погашение долга" : "Личная цель"}
          </p>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Изменить цель"
          title="Изменить"
          onClick={onEdit}
        >
          <Icon name="pen" size={18} stroke={2.4} />
        </button>
      </div>
      <Tags goal={goal} onChange={onTagsChange} onTagClick={onTagClick} activeTag={activeTag} />
      <div className="gl-card-numbers">
        <span className="gl-card-percent">{Math.floor(goal.progress)}%</span>
        <span className="gl-card-sum money">
          <Money value={goal.savedAmount} currency={false} /> из <Money value={goal.targetAmount} />
        </span>
      </div>
      <Progress value={goal.progress} height={16} label="Прогресс цели" />
      <div className="gl-card-facts">
        <div className="glass">
          <div className="caption">Срок</div>
          <div className="gl-card-fact">{goal.deadline ? formatDay(goal.deadline) : "Не задан"}</div>
        </div>
        <div className="glass">
          <div className="caption">{text.need}</div>
          <div className="gl-card-fact">
            <NeedValue facts={facts} />
          </div>
        </div>
      </div>
      <button type="button" className="btn gl-btn-dark" onClick={onContribute}>
        {text.pay}
      </button>
    </section>
  );
}

export function Contributions({ goal, userId, onEdit, onDelete }) {
  const list = [...goal.contributions].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const count = list.length;
  const text = goalText(goal);
  return (
    <section className="card" style={goalVars(goal)}>
      <div className="card-head">
        <h3 className="card-title">{text.payments}</h3>
        {count > 0 && (
          <span className="caption muted">
            {count}{" "}
            {goal.kind === "debt"
              ? plural(count, "платёж", "платежа", "платежей")
              : plural(count, "пополнение", "пополнения", "пополнений")}
          </span>
        )}
      </div>
      {count === 0 && (
        <p className="muted">{goal.kind === "debt" ? "Платежей пока нет" : "Пополнений пока нет"}</p>
      )}
      {list.map((c) => (
        <div key={c.id} className="gl-contrib">
          <span className="gl-contrib-icon" aria-hidden="true">
            <Icon name="plus" size={16} stroke={2.6} />
          </span>
          <span className="gl-contrib-text">
            <span className="gl-contrib-note">{c.note || text.payment}</span>
            <span className="caption muted">
              {c.author && goal.isShared
                ? `${personName(c.author.email)}, ${dayLabel(c.date)}`
                : dayLabel(c.date)}
            </span>
          </span>
          <span className="gl-contrib-amount">
            <Money value={c.amount} sign />
          </span>
          <span className="gl-contrib-actions">
            {c.userId === userId && (
              <>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={goal.kind === "debt" ? "Изменить платёж" : "Изменить пополнение"}
                  onClick={() => onEdit(c)}
                >
                  <Icon name="pen" size={16} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={goal.kind === "debt" ? "Удалить платёж" : "Удалить пополнение"}
                  onClick={() => onDelete(c)}
                >
                  <Icon name="trash" size={16} />
                </button>
              </>
            )}
          </span>
        </div>
      ))}
    </section>
  );
}
