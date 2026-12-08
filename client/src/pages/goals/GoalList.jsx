import { useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../../api";
import { Icon } from "../../ui/Icon";
import { Money } from "../../ui/Money";
import { Progress } from "../../ui/Progress";
import { Segmented } from "../../ui/Segmented";
import { goalStatus, goalVars } from "./goalMath";

const STATUSES = [
  { value: "all", label: "Все" },
  { value: "active", label: "Активные" },
  { value: "reached", label: "Готовые" },
];

export function JoinForm({ onJoin }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    const value = code.trim();
    if (!value) {
      setError("Введите код приглашения");
      return;
    }
    setBusy(true);
    setError(null);
    onJoin(value)
      .then(() => setCode(""))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setBusy(false));
  }

  return (
    <form className="card gl-join" onSubmit={handleSubmit} noValidate>
      <label className="gl-join-title" htmlFor="gl-join-code">
        Вступить в общую цель
      </label>
      <div className="gl-join-row">
        <input
          id="gl-join-code"
          className="input"
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            setError(null);
          }}
          placeholder="Код, например G4R7TB"
          maxLength={6}
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "gl-join-error" : undefined}
        />
        <button type="submit" className="gl-round gl-join-btn" aria-label="Вступить" disabled={busy}>
          <Icon name="arrow-right" size={20} stroke={2.6} />
        </button>
      </div>
      {error && (
        <span className="field-error" id="gl-join-error">
          {error}
        </span>
      )}
    </form>
  );
}

export function GoalList({
  goals,
  total,
  selectedId,
  search,
  status,
  tag,
  loadingMore,
  onSearch,
  onStatus,
  onClearTag,
  onMore,
  onJoin,
}) {
  return (
    <aside className="gl-aside">
      <div className="gl-aside-body">
        <div className="gl-filters">
        <div className="gl-search">
          <Icon name="search" size={16} stroke={2.4} />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Поиск по целям"
            aria-label="Поиск по целям"
          />
          {search && (
            <button type="button" className="icon-btn gl-search-clear" aria-label="Очистить поиск" onClick={() => onSearch("")}>
              <Icon name="close" size={14} stroke={2.6} />
            </button>
          )}
        </div>
        <Segmented wide label="Статус целей" options={STATUSES} value={status} onChange={onStatus} />
        {tag && (
          <div className="gl-active-tag">
            <span>Тег: #{tag}</span>
            <button type="button" className="icon-btn" aria-label={`Сбросить тег ${tag}`} onClick={onClearTag}>
              <Icon name="close" size={14} stroke={2.6} />
            </button>
          </div>
        )}
      </div>
      <h2 className="section-label gl-aside-label">Мои цели</h2>
      <div className="gl-list-scroll">
        {goals.map((goal) => (
          <Link
            key={goal.id}
            to={`/goals/${goal.id}`}
            className="gl-item"
            style={goalVars(goal)}
            aria-current={goal.id === selectedId ? "page" : undefined}
          >
            <span className="gl-item-top">
              <span className="gl-item-name">
                <span className="gl-dot" aria-hidden="true" />
                {goal.title}
              </span>
              <span className="tag gl-kind">
                <Icon name={goal.isShared ? "people" : "person"} size={14} stroke={2.4} />
                {goal.isShared ? "общая" : "личная"}
              </span>
            </span>
            <Progress value={goal.progress} height={8} label={`Прогресс цели ${goal.title}`} />
            <span className="gl-item-bottom">
              <span className="money">
                <Money value={goal.savedAmount} currency={false} /> из <Money value={goal.targetAmount} />
              </span>
              <span className="gl-item-status">{goalStatus(goal)}</span>
            </span>
          </Link>
        ))}
        {goals.length < total && (
          <button type="button" className="btn btn-secondary gl-load-more" disabled={loadingMore} onClick={onMore}>
            {loadingMore ? "Загрузка…" : `Показать ещё (${total - goals.length})`}
          </button>
        )}
      </div>
      <JoinForm onJoin={onJoin} />
      </div>
    </aside>
  );
}
