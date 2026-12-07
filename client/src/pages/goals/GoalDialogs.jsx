import { useState } from "react";
import { getErrorMessage } from "../../api";
import { formatDay, formatNumber, parseAmount, today } from "../../format";
import { COLORS, COLOR_NAMES, accentVar, tileVar } from "../../ui/colors";
import { Field } from "../../ui/Field";
import { Icon } from "../../ui/Icon";
import { Modal } from "../../ui/Modal";
import { Money } from "../../ui/Money";
import { Rub } from "../../ui/Rub";
import { Segmented } from "../../ui/Segmented";
import { goalText, monthsUntil } from "./goalMath";

const KINDS = [
  { value: "save", label: "Накопить" },
  { value: "debt", label: "Погасить долг" },
];

const OWNERS = [
  { value: "me", label: "Только я" },
  { value: "shared", label: "Вместе с другими" },
];

function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  function submit(request) {
    setBusy(true);
    setError(null);
    request().catch((err) => {
      setError(getErrorMessage(err));
      setBusy(false);
    });
  }
  return { busy, error, submit };
}

function AmountInput(props) {
  return (
    <div className="input-wrap">
      <input className="input gl-amount" inputMode="decimal" autoComplete="off" {...props} />
      <span className="input-suffix gl-suffix">
        <Rub />
      </span>
    </div>
  );
}

function TagsInput({ tags, onChange }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(null);

  function add() {
    const tag = value.trim().replace(/^#/, "").toLowerCase();
    if (!tag) return;
    if (tags.length >= 20) {
      setError("Не больше 20 тегов");
      return;
    }
    if (!tags.includes(tag)) onChange([...tags, tag]);
    setValue("");
    setError(null);
  }

  return (
    <Field label="Теги" error={error}>
      {(p) => (
        <div className="gl-tagbox">
          {tags.map((tag) => (
            <span key={tag} className="gl-tag">
              #{tag}
              <button
                type="button"
                aria-label={`Убрать тег ${tag}`}
                onClick={() => onChange(tags.filter((t) => t !== tag))}
              >
                <Icon name="close" size={12} stroke={3} />
              </button>
            </span>
          ))}
          <input
            {...p}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder="добавить тег"
            maxLength={50}
          />
          <button type="button" className="icon-btn" aria-label="Добавить тег" onClick={add}>
            <Icon name="plus" size={16} stroke={2.6} />
          </button>
        </div>
      )}
    </Field>
  );
}

function Choice({ label, hint, ...props }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <Segmented wide label={label} {...props} />
      {hint && <span className="caption muted">{hint}</span>}
    </div>
  );
}

function Preview({ title, kind, color, saved, target, deadline }) {
  const months = monthsUntil(deadline);
  const need = target && months ? Math.max(0, target - saved) / months : null;
  return (
    <div className="gl-preview" style={{ background: tileVar(color) }} aria-hidden="true">
      <div className="gl-preview-main">
        <div className="gl-preview-title">{title || (kind === "debt" ? "Погасить долг" : "Новая цель")}</div>
        <div className="gl-preview-sub">
          <Money value={saved} currency={false} /> из <Money value={target ?? 0} />
          {deadline && `, до ${formatDay(deadline)}`}
        </div>
      </div>
      {need !== null && (
        <div className="gl-preview-need">
          <div className="caption">{goalText({ kind }).need}</div>
          <Money value={need} approx />
        </div>
      )}
    </div>
  );
}

export function GoalDialog({ goal, defaultColor, onSubmit, onDelete, onClose }) {
  const [kind, setKind] = useState(goal?.kind ?? "save");
  const [owner, setOwner] = useState("me");
  const [title, setTitle] = useState(goal?.title ?? "");
  const [amount, setAmount] = useState(goal ? formatNumber(goal.targetAmount) : "");
  const [deadline, setDeadline] = useState(goal?.deadline ?? "");
  const [tags, setTags] = useState([]);
  const [color, setColor] = useState(goal?.color ?? defaultColor);
  const [errors, setErrors] = useState({});
  const { busy, error, submit } = useSubmit();
  const debt = kind === "debt";

  function handleSubmit(e) {
    e.preventDefault();
    const targetAmount = parseAmount(amount);
    const next = {};
    if (!title.trim()) next.title = "Введите название";
    if (targetAmount === null) next.amount = "Введите сумму, например 900,00";
    else if (targetAmount < 1) next.amount = "Сумма не меньше 1,00";
    setErrors(next);
    if (Object.keys(next).length) return;
    const data = { title: title.trim(), targetAmount, deadline: deadline || null, kind, color };
    if (!goal) {
      data.tags = tags;
      data.isShared = owner === "shared";
    }
    submit(() => onSubmit(data));
  }

  return (
    <Modal title={goal ? "Изменить цель" : "Новая цель"} onClose={onClose} width={620}>
      <form className="gl-form" onSubmit={handleSubmit} noValidate>
        <Choice label="Что нужно сделать" options={KINDS} value={kind} onChange={setKind} />
        <Field label={debt ? "Какой долг погасить" : "На что копим"} error={errors.title}>
          {(p) => (
            <input
              {...p}
              className="input"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrors({});
              }}
              maxLength={100}
              autoFocus
            />
          )}
        </Field>
        {!goal && (
          <Choice
            label="Кто копит"
            options={OWNERS}
            value={owner}
            onChange={setOwner}
            hint={owner === "shared" ? "После создания появится код приглашения" : null}
          />
        )}
        <div className="gl-form-row">
          <Field label={debt ? "Сумма долга" : "Сколько нужно"} error={errors.amount}>
            {(p) => (
              <AmountInput
                {...p}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setErrors({});
                }}
              />
            )}
          </Field>
          <Field label="Срок (необязательно)">
            {(p) => (
              <input
                {...p}
                className="input"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            )}
          </Field>
        </div>
        {!goal && <TagsInput tags={tags} onChange={setTags} />}
        <div className="field">
          <span className="field-label">Цвет карточки</span>
          <div className="swatches" role="group" aria-label="Цвет карточки">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className="swatch"
                style={{ background: accentVar(c) }}
                aria-label={COLOR_NAMES[c]}
                aria-pressed={c === color}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
        </div>
        <Preview
          title={title.trim()}
          kind={kind}
          color={color}
          saved={goal?.savedAmount ?? 0}
          target={parseAmount(amount)}
          deadline={deadline}
        />
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions gl-actions">
          {goal && onDelete && (
            <button type="button" className="btn btn-danger gl-delete" onClick={onDelete}>
              <Icon name="trash" size={18} />
              Удалить цель
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className="btn gl-btn-dark" disabled={busy}>
            {goal ? "Сохранить" : "Создать цель"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ContributionDialog({ goal, contribution, onSubmit, onClose }) {
  const [amount, setAmount] = useState(contribution ? formatNumber(contribution.amount) : "");
  const [date, setDate] = useState(contribution?.date ?? today());
  const [note, setNote] = useState(contribution?.note ?? "");
  const [errors, setErrors] = useState({});
  const { busy, error, submit } = useSubmit();
  const text = goalText(goal);
  const debt = goal.kind === "debt";

  function handleSubmit(e) {
    e.preventDefault();
    const value = parseAmount(amount);
    const next = {};
    if (value === null) next.amount = "Введите сумму, например 150,00";
    else if (value <= 0) next.amount = "Сумма должна быть больше нуля";
    if (!date) next.date = "Укажите дату";
    setErrors(next);
    if (Object.keys(next).length) return;
    submit(() => onSubmit({ amount: value, date, note: note.trim() }));
  }

  let title = debt ? "Внести платёж" : "Пополнить цель";
  if (contribution) title = debt ? "Изменить платёж" : "Изменить пополнение";

  return (
    <Modal title={title} onClose={onClose}>
      <form className="gl-form" onSubmit={handleSubmit} noValidate>
        <div className="gl-form-row">
          <Field label="Сумма" error={errors.amount}>
            {(p) => (
              <AmountInput
                {...p}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setErrors({});
                }}
                autoFocus
              />
            )}
          </Field>
          <Field label="Дата" error={errors.date}>
            {(p) => (
              <input
                {...p}
                className="input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            )}
          </Field>
        </div>
        <Field label="Комментарий (необязательно)">
          {(p) => (
            <input
              {...p}
              className="input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
            />
          )}
        </Field>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className="btn gl-btn-dark" disabled={busy}>
            {contribution ? "Сохранить" : text.pay}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ConfirmDialog({ title, text, confirmLabel = "Удалить", onConfirm, onClose }) {
  const { busy, error, submit } = useSubmit();
  return (
    <Modal title={title} onClose={onClose} width={480}>
      <p>{text}</p>
      {error && <p className="form-error">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Отмена
        </button>
        <button type="button" className="btn btn-danger" disabled={busy} onClick={() => submit(onConfirm)}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
