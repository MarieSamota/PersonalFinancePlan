import { useEffect, useId, useState } from "react";
import { fetchItems } from "../../api";
import { Modal } from "../../ui/Modal";
import { Icon } from "../../ui/Icon";
import { Money } from "../../ui/Money";
import { Rub } from "../../ui/Rub";
import { Dot } from "../../ui/Dot";
import { categoryColor, tileVar } from "../../ui/colors";
import { amountError, monthTitle, parseAmount } from "../../format";
import { PERIODS, currentMonth, periodExplain, periodLabel } from "./period";

function byCount(records) {
  const counts = new Map();
  for (const r of records) {
    if (r.type === "expense") counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}

export function LimitDialog({ budget, owners, owner: initialOwner, taken, takenOwner, onSave, onDelete, onClose }) {
  const start = (budget?.startMonth ?? currentMonth()).split("-").map(Number);
  const [owner, setOwner] = useState(budget ? budget.teamId : initialOwner);
  const [category, setCategory] = useState(budget?.category ?? "");
  const [custom, setCustom] = useState(false);
  const [open, setOpen] = useState(false);
  const [names, setNames] = useState([]);
  const [ready, setReady] = useState(Boolean(budget));
  const [amount, setAmount] = useState(budget ? Number(budget.limitAmount).toFixed(2).replace(".", ",") : "");
  const [regular, setRegular] = useState(budget?.isRecurring ?? true);
  const [periodMonths, setPeriodMonths] = useState(budget?.periodMonths ?? 1);
  const [year, setYear] = useState(start[0]);
  const [month, setMonth] = useState(start[1] - 1);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const ids = useId();

  useEffect(() => {
    const controller = new AbortController();
    fetchItems(undefined, controller.signal)
      .then((response) => setNames(byCount(response.data)))
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setReady(true);
      });
    return () => controller.abort();
  }, []);

  const marks = owner === takenOwner ? taken : [];
  const list = [...new Set([...names, ...marks])];
  if (category && !custom && !list.includes(category)) list.unshift(category);
  const showInput = custom || (ready && list.length === 0);
  const startMonth = `${year}-${String(month + 1).padStart(2, "0")}`;
  const shape = { isRecurring: regular, periodMonths, startMonth };
  const teamTitle = owners.find((o) => o.id === owner && o.id !== null)?.title;
  const thisYear = Number(currentMonth().slice(0, 4));
  const years = [];
  for (let y = Math.min(thisYear, start[0]); y <= thisYear + 2; y++) years.push(y);
  const shownAmount = Number(amount.replace(/\s/g, "").replace(",", "."));
  const color = categoryColor(category || "—");

  function pick(name) {
    setCategory(name);
    setCustom(false);
    setOpen(false);
    setErrors((e) => ({ ...e, category: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = {};
    if (!category.trim()) found.category = "Выберите категорию";
    const amountText = amountError(amount);
    if (amountText) found.amount = amountText;
    setErrors(found);
    if (found.category || found.amount) return;
    setSaving(true);
    setFormError(null);
    const error = await onSave({
      teamId: owner,
      category: category.trim(),
      limitAmount: parseAmount(amount),
      startMonth,
      periodMonths,
      isRecurring: regular,
    });
    setSaving(false);
    if (error?.startsWith("Для этой категории")) setErrors({ category: error });
    else if (error) setFormError(error);
  }

  return (
    <Modal title={budget ? "Изменить лимит" : "Новый лимит"} onClose={onClose} width={600}>
      <form className="bud-form" onSubmit={handleSubmit} noValidate>
        {!budget && owners.length > 1 && (
          <div className="field">
            <span className="field-label" id={`${ids}-owner`}>
              Чей лимит
            </span>
            <div className="segmented segmented-wide bud-owners" role="radiogroup" aria-labelledby={`${ids}-owner`}>
              {owners.map((o) => (
                <button
                  key={o.id ?? "mine"}
                  type="button"
                  role="radio"
                  aria-checked={owner === o.id}
                  onClick={() => setOwner(o.id)}
                >
                  <Icon name={o.id === null ? "person" : "people"} size={16} stroke={2.2} />
                  {o.title}
                </button>
              ))}
            </div>
            <span className="bud-hint">В списке только команды, где вы создатель.</span>
          </div>
        )}

        <div className="field bud-select" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
          <span className="field-label" id={`${ids}-cat`}>
            Категория
          </span>
          {!showInput && (
            <button
              type="button"
              className="bud-select-btn"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-labelledby={`${ids}-cat`}
              aria-invalid={Boolean(errors.category)}
              onClick={() => setOpen((v) => !v)}
            >
              {category && <Dot color={color} />}
              <span className="bud-select-text">{category || "Выберите категорию"}</span>
              <span className={`bud-chevron${open ? " open" : ""}`}>
                <Icon name="arrow-right" size={18} stroke={2.6} />
              </span>
            </button>
          )}
          {open && (
            <div className="bud-listbox" role="listbox" aria-labelledby={`${ids}-cat`}>
              {list.map((name) => (
                <button
                  key={name}
                  type="button"
                  role="option"
                  aria-selected={name === category}
                  className="bud-option"
                  onClick={() => pick(name)}
                >
                  <Dot color={categoryColor(name)} />
                  <span className="bud-option-name">{name}</span>
                  {marks.includes(name) && name !== budget?.category && (
                    <span className="bud-option-note">лимит уже есть</span>
                  )}
                </button>
              ))}
              <button
                type="button"
                role="option"
                aria-selected={false}
                className="bud-option"
                onClick={() => {
                  setCustom(true);
                  setCategory("");
                  setOpen(false);
                }}
              >
                <Icon name="plus" size={16} stroke={2.4} />
                <span className="bud-option-name">Другая категория</span>
              </button>
            </div>
          )}
          {showInput && (
            <input
              className="input"
              aria-labelledby={`${ids}-cat`}
              aria-invalid={Boolean(errors.category)}
              maxLength={50}
              autoFocus={custom}
              placeholder="Название категории"
              value={category}
              onChange={(e) => {
                setCustom(true);
                setCategory(e.target.value);
                setErrors((x) => ({ ...x, category: undefined }));
              }}
            />
          )}
          {errors.category && (
            <span className="field-error" role="alert">
              {errors.category}
            </span>
          )}
        </div>

        <div className="field">
          <label className="field-label" htmlFor={`${ids}-sum`}>
            Сумма лимита
          </label>
          <span className="bud-amount" data-invalid={Boolean(errors.amount)}>
            <input
              id={`${ids}-sum`}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              maxLength={16}
              value={amount}
              aria-invalid={Boolean(errors.amount)}
              onChange={(e) => {
                setAmount(e.target.value);
                setErrors((x) => ({ ...x, amount: undefined }));
              }}
            />
            <Rub />
          </span>
          {errors.amount && (
            <span className="field-error" role="alert">
              {errors.amount}
            </span>
          )}
        </div>

        <div className="bud-regular">
          <label className="bud-switch-row">
            Регулярный бюджет
            <button
              type="button"
              role="switch"
              className="bud-switch"
              aria-checked={regular}
              onClick={() => {
                if (regular) setPeriodMonths(1);
                setRegular(!regular);
              }}
            >
              <span className="bud-switch-track">
                <span className="bud-switch-knob" />
              </span>
            </button>
          </label>
          {regular && (
            <div className="chips" role="radiogroup" aria-label="Период">
              {PERIODS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  role="radio"
                  className="chip"
                  aria-checked={periodMonths === p.value}
                  onClick={() => setPeriodMonths(p.value)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="field">
          <span className="field-label" id={`${ids}-month`}>
            {regular ? "Месяц начала" : "Месяц"}
          </span>
          <div className="bud-month">
            <select
              className="input bud-month-select"
              aria-labelledby={`${ids}-month`}
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i}>
                  {monthTitle(year, i).split(" ")[0]}
                </option>
              ))}
            </select>
            <select
              className="input bud-year-select"
              aria-label="Год"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="tile bud-explain">
          <span className="bud-explain-icon">
            <Icon name="info" size={18} stroke={2.4} />
          </span>
          <span>{periodExplain(shape, teamTitle)}</span>
        </div>

        <div className="field">
          <span className="field-label">Так будет выглядеть</span>
          <div className="tile bud-preview" style={{ background: tileVar(color) }}>
            <div className="bud-preview-head">
              <span className="bud-preview-name">{category || "Категория"}</span>
              <span className="bud-preview-sum">
                <Money value={budget?.spent ?? 0} /> из <Money value={shownAmount > 0 ? shownAmount : 0} />
              </span>
            </div>
            <div className="bud-period">
              <Icon name={regular ? "repeat" : "calendar"} size={16} stroke={2.2} />
              <span>{periodLabel(shape)}</span>
            </div>
            <div className="bud-preview-bar" />
          </div>
        </div>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <div className="modal-actions bud-actions">
          {budget && (
            <button type="button" className="btn btn-danger bud-delete" onClick={() => onDelete(budget)}>
              <Icon name="trash" size={18} />
              Удалить
            </button>
          )}
          <button type="button" className="btn btn-secondary bud-cancel" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className="btn bud-submit" disabled={saving}>
            {saving ? "Сохранение…" : "Сохранить"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
