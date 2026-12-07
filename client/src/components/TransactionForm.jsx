import { useState } from "react";

export function TransactionForm({ initialValues, saving, onSubmit, onCancel }) {
  const [amount, setAmount] = useState(initialValues?.amount ?? "");
  const [type, setType] = useState(initialValues?.type ?? "expense");
  const [category, setCategory] = useState(initialValues?.category ?? "");
  const [date, setDate] = useState(
    initialValues?.date ?? new Date().toLocaleDateString("sv-SE"),
  );
  const [description, setDescription] = useState(
    initialValues?.description ?? "",
  );
  const [isRecurring, setIsRecurring] = useState(
    initialValues?.isRecurring ?? false,
  );

  async function handleSubmit(e) {
    e.preventDefault();

    const ok = await onSubmit({
      amount: Number(amount),
      type,
      category,
      date,
      description,
      isRecurring,
    });

    if (ok && !initialValues) {
      setAmount("");
      setCategory("");
      setDescription("");
      setIsRecurring(false);
    }
  }

  return (
    <form className="transaction-form card" onSubmit={handleSubmit}>
      <div className="form-fields">
        <input
          type="number"
          placeholder="Сумма"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="income">Доход</option>
          <option value="expense">Расход</option>
        </select>
        <input
          type="text"
          placeholder="Категория"
          maxLength={50}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <input
          type="text"
          placeholder="Описание"
          maxLength={200}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="form-fields-full"
        />
        <label className="checkbox-field form-fields-full">
          <input
            type="checkbox"
            checked={isRecurring}
            onChange={(e) => setIsRecurring(e.target.checked)}
          />
          Регулярный платёж
        </label>
      </div>
      <div className="form-actions">
        {initialValues && (
          <button type="button" onClick={onCancel} disabled={saving}>
            Отмена
          </button>
        )}
        <button type="submit" disabled={saving}>
          {saving ? "Сохранение..." : initialValues ? "Сохранить" : "Добавить"}
        </button>
      </div>
    </form>
  );
}
