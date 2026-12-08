import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchItems, fetchTeams, addItem, updateItem, deleteItem, getErrorMessage } from "../api";
import { PageHead } from "../ui/PageHead";
import { Icon } from "../ui/Icon";
import { Money } from "../ui/Money";
import { Modal } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { Dot } from "../ui/Dot";
import { EmptyState, ErrorState, Skeleton } from "../ui/States";
import { categoryColor, tileVar } from "../ui/colors";
import { formatDay, formatDayShort, monthFromIndex, monthIndex, monthKey, monthTitle, nextMonthDay, plural, signedAmount, today } from "../format";
import { useDebounce } from "./history/useDebounce";
import { socket } from "../socket";
import { RecordForm } from "./history/RecordForm";
import { Feed } from "./history/Feed";
import { Panel } from "./history/Panel";
import "./history/history.css";

const TYPES = [
  { value: "all", label: "Все" },
  { value: "income", label: "Доходы" },
  { value: "expense", label: "Расходы" },
];

function shiftMonth(key, delta) {
  return monthFromIndex(monthIndex(key) + delta);
}

function byNewest(a, b) {
  return b.date.localeCompare(a.date) || b.id - a.id;
}

function sum(records, type) {
  return records.filter((r) => r.type === type).reduce((s, r) => s + Number(r.amount), 0);
}

function byCount(records, key) {
  const counts = new Map();
  for (const r of records) counts.set(key(r), (counts.get(key(r)) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

export function HistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [dialog, setDialog] = useState(() => (searchParams.get("new") === "1" ? { record: null } : null));
  const [removing, setRemoving] = useState(null);
  const [all, setAll] = useState([]);
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState({ key: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState(null);
  const [month, setMonth] = useState(() => monthKey(today()));
  const [quickKey, setQuickKey] = useState(0);
  const [quickType, setQuickType] = useState("expense");
  const [teams, setTeams] = useState([]);
  const [teamsReady, setTeamsReady] = useState(false);
  const debouncedSearch = useDebounce(search.trim(), 500);

  const requestKey = `${reloadKey}:${debouncedSearch}`;
  const loading = loaded.key !== requestKey;
  const error = loading ? null : loaded.error;

  useEffect(() => {
    if (searchParams.get("new") === "1") setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const controller = new AbortController();
    fetchItems(debouncedSearch, controller.signal)
      .then((response) => {
        setItems(response.data);
        if (!debouncedSearch) setAll(response.data);
        setLoaded({ key: requestKey, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setLoaded({ key: requestKey, error: getErrorMessage(err) });
      });
    return () => controller.abort();
  }, [debouncedSearch, requestKey]);

  useEffect(() => {
    const controller = new AbortController();
    fetchTeams(controller.signal)
      .then((response) => {
        setTeams(response.data);
        setTeamsReady(true);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    function onUserChanged({ scope }) {
      if (scope === "transactions") setReloadKey((k) => k + 1);
    }
    socket.on("user:changed", onUserChanged);
    return () => socket.off("user:changed", onUserChanged);
  }, []);

  const known = useMemo(
    () =>
      byCount(all, (r) => `${r.type}\n${r.category}`).map((k) => {
        const [t, name] = k.split("\n");
        return { type: t, name };
      }),
    [all],
  );

  const recurring = useMemo(() => {
    const seen = new Set();
    return [...all]
      .sort(byNewest)
      .filter((r) => {
        const key = `${r.type}\n${r.description || r.category}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .filter((r) => r.isRecurring)
      .map((r) => ({ ...r, next: nextMonthDay(r.date) }))
      .sort((a, b) => a.next.localeCompare(b.next));
  }, [all]);

  const months = all.map((r) => monthKey(r.date)).concat(monthKey(today())).sort();
  const [year, monthNumber] = month.split("-").map(Number);

  const monthItems = items.filter((r) => monthKey(r.date) === month);
  const typed = monthItems.filter((r) => type === "all" || r.type === type);
  const chips = byCount(typed, (r) => r.category);
  if (category && !chips.includes(category)) chips.push(category);
  const shown = typed.filter((r) => !category || r.category === category).sort(byNewest);
  const filtered = Boolean(debouncedSearch) || type !== "all" || Boolean(category);

  const income = sum(monthItems, "income");
  const expense = sum(monthItems, "expense");
  const incomeCount = monthItems.filter((r) => r.type === "income").length;
  const expenseCount = monthItems.length - incomeCount;

  function putRecord(saved) {
    const update = (list) =>
      list.some((r) => r.id === saved.id) ? list.map((r) => (r.id === saved.id ? saved : r)) : [...list, saved];
    setItems(update);
    setAll(update);
    setMonth(monthKey(saved.date));
  }

  function dropRecord(id) {
    const update = (list) => list.filter((r) => r.id !== id);
    setItems(update);
    setAll(update);
  }

  async function saveRecord(id, data) {
    try {
      const response = id ? await updateItem(id, data) : await addItem(data);
      putRecord(response.data);
      return null;
    } catch (err) {
      if (id && err.response?.status === 404) dropRecord(id);
      return getErrorMessage(err);
    }
  }

  async function confirmDelete() {
    const { record } = removing;
    setRemoving({ record, busy: true, error: null });
    try {
      await deleteItem(record.id);
      dropRecord(record.id);
      setRemoving(null);
    } catch (err) {
      if (err.response?.status === 404) {
        dropRecord(record.id);
        setRemoving(null);
      } else {
        setRemoving({ record, busy: false, error: getErrorMessage(err) });
      }
    }
  }

  return (
    <>
      <PageHead
        title="История"
        subtitle={
          loaded.key === null
            ? "Загрузка…"
            : `${monthItems.length} ${plural(monthItems.length, "запись", "записи", "записей")} за месяц`
        }
      >
        <div className="hist-head-actions">
          <div className="hist-month" role="group" aria-label="Месяц">
            <button
              type="button"
              className="hist-month-btn"
              aria-label="Предыдущий месяц"
              disabled={month <= months[0]}
              onClick={() => setMonth(shiftMonth(month, -1))}
            >
              <Icon name="arrow-left" size={18} />
            </button>
            <span className="hist-month-title" aria-live="polite">
              {monthTitle(year, monthNumber - 1)}
            </span>
            <button
              type="button"
              className="hist-month-btn"
              aria-label="Следующий месяц"
              disabled={month >= months.at(-1)}
              onClick={() => setMonth(shiftMonth(month, 1))}
            >
              <Icon name="arrow-right" size={18} />
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setDialog({ record: null })}>
            <span className="btn-plus">
              <Icon name="plus" size={18} />
            </span>
            Новая запись
          </button>
        </div>
      </PageHead>

      <div className="hist-tiles">
        {loaded.key === null ? (
          [0, 1, 2, 3].map((i) => <Skeleton key={i} height={128} />)
        ) : (
          <>
            <div className="tile hist-tile" style={{ background: tileVar("sage") }}>
              <span className="hist-tile-label">Доходы</span>
              <span className="hist-tile-number">
                <Money value={income} sign />
              </span>
              <span className="caption">
                {incomeCount} {plural(incomeCount, "поступление", "поступления", "поступлений")}
              </span>
            </div>
            <div className="tile hist-tile" style={{ background: tileVar("rose") }}>
              <span className="hist-tile-label">Расходы</span>
              <span className="hist-tile-number">
                <Money value={-expense} />
              </span>
              <span className="caption">
                {expenseCount} {plural(expenseCount, "трата", "траты", "трат")}
              </span>
            </div>
            <div className="tile hist-tile" style={{ background: tileVar("fog") }}>
              <span className="hist-tile-label">Остаток месяца</span>
              <span className="hist-tile-number">
                <Money value={income - expense} sign />
              </span>
              <span className="caption">доходы минус расходы</span>
            </div>
            <div className="tile hist-tile" style={{ background: tileVar("stone") }}>
              <span className="hist-tile-label">Средняя трата</span>
              <span className="hist-tile-number">
                <Money value={expenseCount ? expense / expenseCount : 0} />
              </span>
              <span className="caption">на одну трату</span>
            </div>
          </>
        )}
      </div>

      <div className="hist-main">
        <div className="hist-side">
          <Panel title="Быстро добавить" icon="plus" tone={quickType === "income" ? "sage" : "rose"}>
            <div className="hist-quick">
              <RecordForm
                key={quickKey}
                categories={known}
                teams={teams}
                initialType={quickType}
                onTypeChange={setQuickType}
                submitLabel="Записать"
                onSave={async (data) => {
                  const err = await saveRecord(null, data);
                  if (!err) setQuickKey((k) => k + 1);
                  return err;
                }}
              />
            </div>
          </Panel>
          {recurring.length > 0 && (
            <Panel
              title="Регулярные"
              note={`ближайшая ${formatDayShort(recurring[0].next)}`}
              icon="repeat"
              count={recurring.length}
            >
              <ul className="hist-reg">
                {recurring.map((r) => (
                  <li key={r.id} className="hist-reg-item">
                    <Dot color={categoryColor(r.category)} />
                    <span className="hist-reg-text">
                      <span className="hist-reg-title">{r.description || r.category}</span>
                      <span className="hist-reg-note">{formatDayShort(r.next)}</span>
                    </span>
                    <span className="hist-reg-sum">
                      <Money value={signedAmount(r)} sign />
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <section className="card hist-feed" aria-label="Записи">
          <div className="hist-filters">
            <label className="hist-search">
              <Icon name="search" size={20} />
              <input
                type="search"
                aria-label="Поиск по описанию и категории"
                placeholder="Найти: кофе, проездной"
                maxLength={100}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <Segmented
              options={TYPES}
              value={type}
              onChange={(value) => {
                setType(value);
                setCategory(null);
              }}
              label="Тип записей"
            />
          </div>
          {chips.length > 0 && (
            <div className="chips hist-chips" role="group" aria-label="Категория">
              <button type="button" className="chip" aria-pressed={!category} onClick={() => setCategory(null)}>
                Все категории
              </button>
              {chips.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="chip"
                  aria-pressed={category === name}
                  onClick={() => setCategory(category === name ? null : name)}
                >
                  <Dot color={categoryColor(name)} />
                  {name}
                </button>
              ))}
            </div>
          )}

          {loading && (
            <div className="hist-loading">
              <Skeleton height={56} />
              <Skeleton height={56} />
              <Skeleton height={56} />
            </div>
          )}
          {error && <ErrorState text={error} onRetry={() => setReloadKey((k) => k + 1)} />}
          {!loading && !error && shown.length === 0 && (
            <EmptyState
              title={filtered ? "Ничего не найдено" : "За этот месяц записей нет"}
              text={filtered ? "Измените поиск или фильтры" : null}
            />
          )}
          {!loading && !error && shown.length > 0 && (
            <Feed
              records={shown}
              teams={teams}
              teamsReady={teamsReady}
              onEdit={(record) => setDialog({ record })}
              onDelete={(record) => setRemoving({ record })}
            />
          )}
        </section>
      </div>

      {dialog && (
        <Modal title={dialog.record ? "Изменить запись" : "Новая запись"} onClose={() => setDialog(null)} width={600}>
          <RecordForm
            record={dialog.record}
            categories={known}
            teams={teams}
            teamsReady={teamsReady}
            onCancel={() => setDialog(null)}
            onSave={async (data) => {
              const err = await saveRecord(dialog.record?.id, data);
              if (!err) setDialog(null);
              return err;
            }}
          />
        </Modal>
      )}

      {removing && (
        <Modal title="Удалить запись?" onClose={() => setRemoving(null)} width={460}>
          <div className="hist-confirm">
            <span className="hist-confirm-title">
              {removing.record.description || removing.record.category}
            </span>
            <span className="muted">
              <Money value={signedAmount(removing.record)} sign />, {formatDay(removing.record.date)}
            </span>
          </div>
          <p className="muted">Отменить удаление будет нельзя.</p>
          {removing.error && (
            <p className="form-error" role="alert">
              {removing.error}
            </p>
          )}
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setRemoving(null)}>
              Отмена
            </button>
            <button type="button" className="btn btn-danger" disabled={removing.busy} onClick={confirmDelete}>
              {removing.busy ? "Удаление…" : "Удалить"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
