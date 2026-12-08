import { useState } from "react";
import { addGoalItem, buyGoalItem, getErrorMessage, unbuyGoalItem, updateGoalItem } from "../../api";
import { formatNumber, parseAmount } from "../../format";
import { Icon } from "../../ui/Icon";
import { Money } from "../../ui/Money";
import { personName } from "../../ui/people";

function readPrice(text) {
  if (!text.trim()) return { value: null };
  const value = parseAmount(text);
  if (!value) return { error: "Цена – число больше нуля, например 8,00" };
  return { value };
}

function useRequest(onChange) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  function run(request, done) {
    setBusy(true);
    setError(null);
    request()
      .then((res) => {
        onChange(res.data);
        done?.();
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setBusy(false));
  }
  return { busy, error, setError, run };
}

function Check({ bought, label, onClick, disabled }) {
  const dot = (
    <span className={bought ? "gl-check-dot on" : "gl-check-dot"}>
      {bought && <Icon name="check" size={16} stroke={3} />}
    </span>
  );
  if (!onClick) {
    return (
      <span className="gl-check" aria-hidden="true">
        {dot}
      </span>
    );
  }
  return (
    <button type="button" className="gl-check" aria-label={label} onClick={onClick} disabled={disabled}>
      {dot}
    </button>
  );
}

function ItemRow({ goal, item, userId, onChange, onDelete }) {
  const [mode, setMode] = useState(null);
  const [amount, setAmount] = useState("");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const { busy, error, setError, run } = useRequest(onChange);
  const bought = item.boughtAmount !== null;
  const canEdit = goal.userId === userId || item.addedById === userId;
  const plan = item.plannedAmount ? formatNumber(item.plannedAmount) : "";

  function open(next) {
    setAmount(plan);
    setTitle(item.title);
    setPrice(plan);
    setError(null);
    setMode(next);
  }

  function savePay(e) {
    e.preventDefault();
    const value = parseAmount(amount);
    if (value === null) setError("Введите сумму, например 14,50");
    else if (value <= 0) setError("Сумма должна быть больше нуля");
    else
      run(
        () => buyGoalItem(goal.id, item.id, value),
        () => setMode(null),
      );
  }

  function saveEdit(e) {
    e.preventDefault();
    const name = title.trim();
    const planned = readPrice(price);
    if (!name) setError("Введите название");
    else if (planned.error) setError(planned.error);
    else
      run(
        () => updateGoalItem(goal.id, item.id, { title: name, plannedAmount: planned.value }),
        () => setMode(null),
      );
  }

  let note = "нужно купить";
  if (bought) note = item.boughtBy ? `Оплата: ${personName(item.boughtBy.email)}` : "Оплата: бывший участник";

  return (
    <li className="gl-shop-item">
      <div className="gl-shop-row">
        <Check
          bought={bought}
          label={`Снять отметку «${item.title}»`}
          onClick={
            bought && item.boughtById === userId ? () => run(() => unbuyGoalItem(goal.id, item.id)) : null
          }
          disabled={busy}
        />
        <span className="gl-shop-text">
          <span className="gl-shop-title">{item.title}</span>
          <span className="caption muted">
            {note}
            {bought && item.plannedAmount && (
              <>
                , план <Money value={item.plannedAmount} approx />
              </>
            )}
          </span>
        </span>
        {bought && (
          <span className="gl-shop-sum">
            <Money value={item.boughtAmount} />
          </span>
        )}
        {!bought && item.plannedAmount && (
          <span className="gl-shop-plan">
            <Money value={item.plannedAmount} approx />
          </span>
        )}
        {!bought && mode !== "pay" && (
          <button type="button" className="btn btn-secondary gl-pill" onClick={() => open("pay")}>
            Куплено
          </button>
        )}
        {canEdit && mode !== "edit" ? (
          <button
            type="button"
            className="icon-btn gl-shop-edit"
            aria-label={`Изменить «${item.title}»`}
            onClick={() => open("edit")}
          >
            <Icon name="pen" size={16} />
          </button>
        ) : (
          <span className="gl-shop-gap" />
        )}
      </div>
      {mode === "pay" && (
        <form className="gl-shop-form" onSubmit={savePay} noValidate>
          <label className="gl-shop-label" htmlFor={`gl-pay-${item.id}`}>
            Заплатили
          </label>
          <input
            id={`gl-pay-${item.id}`}
            className="gl-shop-input"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            autoComplete="off"
            autoFocus
          />
          <button type="button" className="btn gl-pill gl-ghost" onClick={() => setMode(null)}>
            Отмена
          </button>
          <button type="submit" className="btn gl-pill gl-ok" disabled={busy}>
            Сохранить
          </button>
        </form>
      )}
      {mode === "edit" && (
        <form className="gl-shop-form" onSubmit={saveEdit} noValidate>
          <input
            className="gl-shop-input gl-shop-name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Название"
            maxLength={100}
            autoFocus
          />
          <input
            className="gl-shop-input"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="≈ цена"
            aria-label="Примерная цена"
            inputMode="decimal"
            autoComplete="off"
          />
          <div className="gl-shop-actions">
            <button
              type="button"
              className="icon-btn gl-shop-edit"
              aria-label={`Удалить «${item.title}»`}
              onClick={() => onDelete(item)}
            >
              <Icon name="trash" size={16} />
            </button>
            <button type="button" className="btn gl-pill gl-ghost" onClick={() => setMode(null)}>
              Отмена
            </button>
            <button type="submit" className="btn gl-pill gl-ok" disabled={busy}>
              Сохранить
            </button>
          </div>
        </form>
      )}
      {error && <span className="field-error">{error}</span>}
    </li>
  );
}

function AddItem({ goalId, onChange }) {
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const { busy, error, setError, run } = useRequest(onChange);

  function handleSubmit(e) {
    e.preventDefault();
    const name = title.trim();
    const planned = readPrice(price);
    if (!name) setError("Введите, что купить");
    else if (planned.error) setError(planned.error);
    else
      run(
        () => addGoalItem(goalId, { title: name, plannedAmount: planned.value }),
        () => {
          setTitle("");
          setPrice("");
        },
      );
  }

  return (
    <>
      <form className="gl-shop-add" onSubmit={handleSubmit} noValidate>
        <input
          className="input"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setError(null);
          }}
          placeholder="Что ещё купить"
          aria-label="Что ещё купить"
          maxLength={100}
        />
        <input
          className="input gl-shop-price"
          value={price}
          onChange={(e) => {
            setPrice(e.target.value);
            setError(null);
          }}
          placeholder="≈ цена"
          aria-label="Примерная цена"
          inputMode="decimal"
          autoComplete="off"
        />
        <button type="submit" className="gl-round" aria-label="Добавить в список" disabled={busy}>
          <Icon name="plus" size={20} stroke={2.6} />
        </button>
      </form>
      {error && <span className="field-error">{error}</span>}
    </>
  );
}

export function Shopping({ goal, userId, onChange, onDelete }) {
  const bought = goal.items.filter((i) => i.boughtAmount !== null).length;
  const rest = goal.items
    .filter((i) => i.boughtAmount === null)
    .reduce((total, i) => total + (i.plannedAmount ?? 0), 0);

  return (
    <section className="card gl-shop">
      <div className="card-head">
        <h3 className="card-title">Что купить</h3>
        {goal.items.length > 0 && (
          <span className="caption muted">
            куплено {bought} из {goal.items.length}
          </span>
        )}
      </div>
      {goal.items.length === 0 && <p className="muted">Список пока пуст</p>}
      <ul className="gl-shop-list">
        {goal.items.map((item) => (
          <ItemRow
            key={item.id}
            goal={goal}
            item={item}
            userId={userId}
            onChange={onChange}
            onDelete={onDelete}
          />
        ))}
      </ul>
      {rest > 0 && (
        <div className="gl-shop-rest">
          <span className="muted">Ещё купить примерно на</span>
          <Money value={rest} approx />
        </div>
      )}
      <AddItem goalId={goal.id} onChange={onChange} />
    </section>
  );
}
