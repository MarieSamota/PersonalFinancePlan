import { useEffect, useState } from "react";
import {
  fetchItems,
  addItem,
  updateItem,
  deleteItem,
  getErrorMessage,
} from "../api";
import { useDebounce } from "../hooks/useDebounce";
import { TransactionForm } from "./TransactionForm";
import { TransactionList } from "./TransactionList";
import { Stats } from "./Stats";

function sumByType(items, type) {
  return items
    .filter((t) => t.type === type)
    .reduce((sum, t) => sum + Number(t.amount), 0);
}

export function TransactionManager() {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState({ key: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingIds, setDeletingIds] = useState([]);
  const [actionError, setActionError] = useState(null);
  const [filterType, setFilterType] = useState("all");
  const [filterRecurring, setFilterRecurring] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);

  const requestKey = `${reloadKey}:${debouncedSearch}`;
  const loading = loaded.key !== requestKey;
  const error = loading ? null : loaded.error;

  useEffect(() => {
    const controller = new AbortController();
    fetchItems(debouncedSearch, controller.signal)
      .then((response) => {
        setItems(response.data);
        setLoaded({ key: requestKey, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setLoaded({ key: requestKey, error: getErrorMessage(err) });
      });
    return () => controller.abort();
  }, [debouncedSearch, requestKey]);

  const filteredItems = items.filter(
    (t) =>
      (filterType === "all" || t.type === filterType) &&
      (filterRecurring === "all" ||
        (filterRecurring === "recurring" && t.isRecurring) ||
        (filterRecurring === "oneoff" && !t.isRecurring)),
  );

  const income = sumByType(filteredItems, "income");
  const expense = sumByType(filteredItems, "expense");

  function showError(message, err) {
    if (err.response?.status === 401) return;
    setActionError(`${message}: ${getErrorMessage(err)}`);
  }

  async function handleAdd(data) {
    setSaving(true);
    setActionError(null);
    try {
      const response = await addItem(data);
      setItems((prev) => [...prev, response.data]);
      return true;
    } catch (err) {
      showError("Не удалось добавить транзакцию", err);
      return false;
    } finally {
      setSaving(false);
    }
  }

  function removeFromList(id) {
    setItems((prev) => prev.filter((t) => t.id !== id));
    setEditing((current) => (current?.id === id ? null : current));
  }

  async function handleUpdate(id, data) {
    setSaving(true);
    setActionError(null);
    try {
      const response = await updateItem(id, data);
      setItems((prev) => prev.map((t) => (t.id === id ? response.data : t)));
      setEditing(null);
      return true;
    } catch (err) {
      if (err.response?.status === 404) {
        removeFromList(id);
      }
      showError("Не удалось сохранить изменения", err);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setDeletingIds((prev) => [...prev, id]);
    setActionError(null);
    try {
      await deleteItem(id);
      removeFromList(id);
    } catch (err) {
      if (err.response?.status === 404) {
        removeFromList(id);
      } else {
        showError("Не удалось удалить транзакцию", err);
      }
    } finally {
      setDeletingIds((prev) => prev.filter((d) => d !== id));
    }
  }

  function handleSubmit(data) {
    return editing ? handleUpdate(editing.id, data) : handleAdd(data);
  }

  return (
    <>
      <Stats income={income} expense={expense} balance={income - expense} />
      {actionError && (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      )}
      <TransactionForm
        key={editing?.id ?? "new"}
        initialValues={editing}
        saving={saving}
        onSubmit={handleSubmit}
        onCancel={() => setEditing(null)}
      />
      <TransactionList
        items={filteredItems}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((key) => key + 1)}
        deletingIds={deletingIds}
        onEdit={setEditing}
        onDelete={handleDelete}
        filterType={filterType}
        onFilterTypeChange={setFilterType}
        filterRecurring={filterRecurring}
        onFilterRecurringChange={setFilterRecurring}
        search={search}
        onSearchChange={setSearch}
      />
    </>
  );
}
