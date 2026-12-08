import { useEffect, useId, useState } from "react";
import { Segmented } from "../../ui/Segmented";
import { Select } from "../../ui/Select";
import { Switch } from "../../ui/Switch";
import { Field } from "../../ui/Field";
import { Dot } from "../../ui/Dot";
import { Icon } from "../../ui/Icon";
import { Rub } from "../../ui/Rub";
import { Money } from "../../ui/Money";
import { categoryColor } from "../../ui/colors";
import { amountError, formatDay, signedAmount, today } from "../../format";
import { fetchBudgets } from "../../api";

const TYPES = [
  { value: "expense", label: "Расход" },
  { value: "income", label: "Доход" },
];

const LETTER = /\p{L}/u;

function validate({ amount, category, date }) {
  const errors = {};
  const amountText = amountError(amount);
  if (amountText) errors.amount = amountText;
  if (!category) errors.category = "Выберите или введите категорию";
  else if (!LETTER.test(category)) errors.category = "В названии категории нужны буквы";
  if (!date) errors.date = "Укажите дату";
  else if (Math.abs(Number(date.slice(0, 4)) - Number(today().slice(0, 4))) > 125) errors.date = "Проверьте год";
  return errors;
}

function limitLeft({ limits, type, teamId, category, date, amount, record }) {
  if (type !== "expense" || limits.teamId !== teamId) return null;
  const month = date.slice(0, 7);
  const name = category.trim().toLowerCase();
  const inPeriod = (b, day) => b.period.from <= day.slice(0, 7) && day.slice(0, 7) <= b.period.to;
  const limit = limits.list.find(
    (b) => b.status === "active" && b.category.toLowerCase() === name && inPeriod(b, month),
  );
  if (!limit) return null;
  const value = Number(amount.replace(/\s/g, "").replace(",", "."));
  let left = limit.remaining - (Number.isFinite(value) ? value : 0);
  const counted =
    record?.type === "expense" &&
    (record.teamId ?? null) === teamId &&
    record.category.toLowerCase() === name &&
    inPeriod(limit, record.date);
  if (counted) left += Number(record.amount);
  return { category: limit.category, left };
}

export function RecordForm({
  record,
  categories,
  teams = [],
  teamsReady = false,
  initialType = "expense",
  onTypeChange,
  onSave,
  onCancel,
  submitLabel = "Сохранить",
}) {
  const lostTeam = teamsReady && Boolean(record?.teamId) && !teams.some((t) => t.id === record.teamId);
  const [type, setType] = useState(record?.type ?? initialType);
  const [amount, setAmount] = useState(record ? Number(record.amount).toFixed(2).replace(".", ",") : "");
  const [category, setCategory] = useState(record?.category ?? "");
  const [custom, setCustom] = useState(false);
  const [date, setDate] = useState(record?.date ?? today());
  const [description, setDescription] = useState(record?.description ?? "");
  const [isRecurring, setIsRecurring] = useState(record?.isRecurring ?? false);
  const [teamId, setTeamId] = useState(record?.teamId ?? null);
  const [limits, setLimits] = useState({ teamId: undefined, list: [] });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const amountId = useId();
  const categoryId = useId();
  const budgetId = useId();
  const recurringId = useId();

  useEffect(() => {
    if (type !== "expense" || lostTeam) return;
    const controller = new AbortController();
    fetchBudgets(teamId, controller.signal)
      .then((response) => setLimits({ teamId, list: response.data.budgets }))
      .catch(() => {});
    return () => controller.abort();
  }, [type, teamId, lostTeam]);

  const left = limitLeft({ limits, type, teamId, category, date, amount, record });
  const team = teams.find((t) => t.id === teamId);

  const names = (value) => categories.filter((c) => c.type === value).map((c) => c.name);
  const list = names(type);
  const showInput = custom || list.length === 0 || (category !== "" && !list.includes(category));

  function clear(field) {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function changeType(value) {
    setType(value);
    onTypeChange?.(value);
    if (!custom && !names(value).includes(category)) setCategory("");
  }

  const teamOptions = [
    { value: null, label: "Личный", icon: "person" },
    ...teams.map((t) => ({ value: t.id, label: t.title, icon: "people" })),
  ];

  function pick(name) {
    setCustom(false);
    setCategory(name);
    clear("category");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const data = {
      amount: amount.replace(/\s/g, "").replace(",", "."),
      type,
      category: category.trim(),
      date,
      description: description.trim(),
      isRecurring,
      teamId: type === "expense" ? teamId : null,
    };
    const found = validate(data);
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    setSaving(true);
    setFormError(null);
    const error = await onSave({ ...data, amount: Number(data.amount) });
    setSaving(false);
    if (error) setFormError(error);
  }

  if (lostTeam) {
    return (
      <div className="hist-form">
        <div className="hist-confirm">
          <span className="hist-confirm-title">{record.description || record.category}</span>
          <span className="muted">
            <Money value={signedAmount(record)} sign />, {formatDay(record.date)}
          </span>
        </div>
        <p className="muted">
          Командный расход. Вы больше не в этой команде, поэтому изменить или удалить его нельзя.
        </p>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Закрыть
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="hist-form" onSubmit={handleSubmit} noValidate>
      <Segmented options={TYPES} value={type} onChange={changeType} wide label="Тип записи" />

      <div className="hist-amount-wrap">
        <div className={`hist-amount ${type}`}>
          <label className="field-label" htmlFor={amountId}>
            Сумма
          </label>
          <div className="hist-amount-row">
            <input
              id={amountId}
              className="hist-amount-input"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              maxLength={16}
              value={amount}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? `${amountId}-error` : undefined}
              onChange={(e) => {
                setAmount(e.target.value);
                clear("amount");
              }}
            />
            <Rub />
          </div>
          <div className="hist-left-slot">
            {left && (
              <span className="hist-left">
                {left.left >= 0 ? (
                  <>
                    После записи по бюджету «{left.category}» останется <Money value={left.left} />
                  </>
                ) : (
                  <>
                    После записи бюджет «{left.category}» будет превышен на <Money value={-left.left} />
                  </>
                )}
              </span>
            )}
          </div>
        </div>
        {errors.amount && (
          <span className="field-error" id={`${amountId}-error`}>
            {errors.amount}
          </span>
        )}
      </div>

      <div className="field">
        <span className="field-label" id={categoryId}>
          Категория
        </span>
        {list.length > 0 && (
          <div className="chips" role="group" aria-labelledby={categoryId}>
            {list.map((name) => (
              <button
                key={name}
                type="button"
                className="chip"
                aria-pressed={!showInput && category === name}
                onClick={() => pick(name)}
              >
                <Dot color={categoryColor(name)} />
                {name}
              </button>
            ))}
            <button
              type="button"
              className="chip"
              aria-pressed={showInput}
              onClick={() => {
                setCustom(true);
                setCategory("");
                clear("category");
              }}
            >
              <Icon name="plus" size={16} />
              Новая
            </button>
          </div>
        )}
        {!showInput && errors.category && <span className="field-error">{errors.category}</span>}
      </div>

      {showInput && (
        <Field label="Название категории" error={errors.category}>
          {(p) => (
            <input
              className="input"
              {...p}
              maxLength={50}
              autoFocus={custom}
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                clear("category");
              }}
            />
          )}
        </Field>
      )}

      <div className="hist-form-row">
        <Field label="Описание" error={errors.description}>
          {(p) => (
            <input
              className="input"
              {...p}
              maxLength={200}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                clear("description");
              }}
            />
          )}
        </Field>
        <Field label="Дата" error={errors.date}>
          {(p) => (
            <input
              className="input"
              type="date"
              {...p}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                clear("date");
              }}
            />
          )}
        </Field>
      </div>

      <Switch id={recurringId} label="Повторять каждый месяц" checked={isRecurring} onChange={setIsRecurring} />

      {teams.length > 0 && (
        <div className="field">
          <span className="field-label" id={budgetId}>
            Бюджет
          </span>
          <Select
            ariaLabelledby={budgetId}
            value={type === "expense" ? teamId : null}
            onChange={setTeamId}
            options={
              type === "expense"
                ? teamOptions
                : [{ value: null, label: "Личный (только для расходов)", icon: "person" }]
            }
            searchable={type === "expense" && teamOptions.length >= 6}
            searchPlaceholder="Найти команду…"
            disabled={type !== "expense"}
          />
          {type === "expense" && team && (
            <span className="hist-budget-note">
              Расход попадёт в бюджеты команды «{team.title}», его увидят все участники.
            </span>
          )}
        </div>
      )}

      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}

      {onCancel ? (
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Отмена
          </button>
          <button type="submit" className="btn hist-submit" disabled={saving}>
            {saving ? "Сохранение…" : submitLabel}
          </button>
        </div>
      ) : (
        <button type="submit" className="btn hist-submit hist-submit-wide" disabled={saving}>
          {saving ? "Сохранение…" : submitLabel}
        </button>
      )}
    </form>
  );
}
