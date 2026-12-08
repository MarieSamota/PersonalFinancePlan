import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { socket } from "../socket";
import { useAuth } from "../hooks/useAuth";
import { useNotice } from "../hooks/useNotice";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { PageHead } from "../ui/PageHead";
import { Icon } from "../ui/Icon";
import { Money } from "../ui/Money";
import { Skeleton } from "../ui/States";
import { tileVar } from "../ui/colors";
import { daysLeftInMonth, monthTitle, parseDay, plural, today } from "../format";
import {
  createBudget,
  deleteBudget,
  deleteTeam,
  fetchBudgets,
  fetchTeam,
  fetchTeamTransactions,
  fetchTeams,
  getErrorMessage,
  joinTeam,
  removeMember,
  updateBudget,
} from "../api";
import { BudgetCard } from "./budgets/BudgetCard";
import { LimitDialog } from "./budgets/LimitDialog";
import { TeamCard, TeamTransactionsCard, TeamsCard } from "./budgets/TeamCards";
import { CreateTeamDialog, JoinDialog, RenameTeamDialog } from "./budgets/TeamDialogs";
import "./budgets/budgets.css";

function subtitle() {
  const day = today();
  const now = parseDay(day);
  const days = daysLeftInMonth(day);
  const left = days > 1 ? `до конца месяца ${days} ${plural(days, "день", "дня", "дней")}` : "последний день месяца";
  return `${monthTitle(now.getFullYear(), now.getMonth())}, ${left}`;
}

export function BudgetsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const teamId = Number(searchParams.get("team")) || null;
  const [state, setState] = useState({ key: null, data: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useNotice();
  const teamsRef = useRef([]);

  const requestKey = `${teamId}:${reloadKey}`;
  const loading = state.key !== requestKey;
  const data = loading ? null : state.data;
  const error = loading ? null : state.error;
  const teams = state.data?.teams ?? [];

  useEffect(() => {
    teamsRef.current = teams;
  });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      fetchTeams(signal),
      fetchBudgets(teamId, signal),
      teamId ? fetchTeam(teamId, signal) : null,
      teamId ? fetchTeamTransactions(teamId, signal) : null,
    ])
      .then(([teamsRes, overviewRes, teamRes, txRes]) =>
        setState({
          key: requestKey,
          data: {
            teams: teamsRes.data,
            overview: overviewRes.data,
            team: teamRes?.data ?? null,
            transactions: txRes?.data ?? [],
          },
          error: null,
        }),
      )
      .catch((err) => {
        if (signal.aborted) return;
        if (teamId && err.response?.status === 404) {
          setNotice(getErrorMessage(err));
          setSearchParams({}, { replace: true });
          return;
        }
        setState({ key: requestKey, data: null, error: getErrorMessage(err) });
      });
    return () => controller.abort();
  }, [teamId, requestKey, refreshKey, setSearchParams, setNotice]);

  useEffect(() => {
    const refresh = () => setRefreshKey((k) => k + 1);
    const titleOf = (id) => teamsRef.current.find((t) => t.id === id)?.title ?? "";

    function onBudgets(payload) {
      setState((prev) =>
        prev.data && prev.data.overview.teamId === payload.teamId
          ? { ...prev, data: { ...prev.data, overview: { ...payload, canEdit: prev.data.overview.canEdit } } }
          : prev,
      );
    }

    function onLeft({ teamId: id, userId, removed }) {
      if (userId === user.id) {
        if (removed) setNotice(`Вас исключили из команды «${titleOf(id)}»`);
        if (id === teamId) {
          setSearchParams({}, { replace: true });
          return;
        }
      }
      refresh();
    }

    function onDeleted({ teamId: id, title }) {
      setNotice(`Команда «${title}» удалена`);
      if (id === teamId) setSearchParams({}, { replace: true });
      else refresh();
    }

    function setOnline(userId, online) {
      setState((prev) =>
        prev.data?.team
          ? {
              ...prev,
              data: {
                ...prev.data,
                team: {
                  ...prev.data.team,
                  members: prev.data.team.members.map((m) => (m.id === userId ? { ...m, online } : m)),
                },
              },
            }
          : prev,
      );
    }

    function onTransaction({ teamId: id, action, transaction }) {
      if (id !== teamId) return;
      setState((prev) => {
        if (!prev.data) return prev;
        const list = prev.data.transactions ?? [];
        let next;
        if (action === "deleted") {
          next = list.filter((t) => t.id !== transaction.id);
        } else if (list.some((t) => t.id === transaction.id)) {
          next = list.map((t) => (t.id === transaction.id ? transaction : t));
        } else {
          next = [transaction, ...list];
        }
        next.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
        return { ...prev, data: { ...prev.data, transactions: next } };
      });
    }

    function onUserChanged({ scope }) {
      if (!teamId && (scope === "budgets" || scope === "transactions")) refresh();
    }

    const onOnline = ({ userId }) => setOnline(userId, true);
    const onOffline = ({ userId }) => setOnline(userId, false);

    socket.on("team:budgets", onBudgets);
    socket.on("team:transaction", onTransaction);
    socket.on("team:member-joined", refresh);
    socket.on("team:member-left", onLeft);
    socket.on("team:updated", refresh);
    socket.on("team:deleted", onDeleted);
    socket.on("team:online", onOnline);
    socket.on("team:offline", onOffline);
    socket.on("user:changed", onUserChanged);
    return () => {
      socket.off("team:budgets", onBudgets);
      socket.off("team:transaction", onTransaction);
      socket.off("team:member-joined", refresh);
      socket.off("team:member-left", onLeft);
      socket.off("team:updated", refresh);
      socket.off("team:deleted", onDeleted);
      socket.off("team:online", onOnline);
      socket.off("team:offline", onOffline);
      socket.off("user:changed", onUserChanged);
    };
  }, [teamId, user.id, setSearchParams, setNotice]);

  function openTab(id) {
    setSearchParams(id ? { team: String(id) } : {});
  }

  function refresh() {
    setRefreshKey((k) => k + 1);
  }

  const overview = data?.overview;
  const team = data?.team;
  const canEdit = Boolean(overview?.canEdit);
  const active = overview?.budgets.filter((b) => b.status === "active") ?? [];
  const upcoming = overview?.budgets.filter((b) => b.status === "upcoming") ?? [];
  const ended = overview?.budgets.filter((b) => b.status === "ended") ?? [];
  const totals = overview?.totals;
  const owners = [{ id: null, title: "Мой" }, ...teams.filter((t) => t.role === "owner")];
  const editing = dialog?.type === "limit" && dialog.id ? overview?.budgets.find((b) => b.id === dialog.id) : null;

  async function saveLimit({ teamId: owner, ...fields }) {
    try {
      if (editing) {
        await updateBudget(editing.id, { ...fields, version: editing.version });
      } else {
        await createBudget(owner ? { teamId: owner, ...fields } : fields);
      }
      setDialog(null);
      if (!editing && owner !== teamId) openTab(owner);
      else refresh();
      return null;
    } catch (err) {
      if (err.response?.status === 409 || err.response?.status === 404) refresh();
      return getErrorMessage(err);
    }
  }

  async function run(action, after) {
    try {
      await action();
      setDialog(null);
      after();
      return null;
    } catch (err) {
      return getErrorMessage(err);
    }
  }

  async function join(code) {
    const value = code.trim().toUpperCase();
    if (!value) {
      setDialog({ type: "join", code: "", error: null });
      return;
    }
    try {
      const response = await joinTeam(value);
      openTab(response.data.id);
    } catch (err) {
      setDialog({ type: "join", code: value, error: getErrorMessage(err) });
    }
  }

  const tabs = [{ id: null, title: "Мои" }, ...teams];
  const pct = totals?.limit ? Math.floor((totals.spent / totals.limit) * 100) : 0;
  const hint = team
    ? `В эти лимиты попадают только расходы, отнесённые к команде «${team.title}». Лимиты и расходы команды видят все участники.`
    : "Личные лимиты. Расход считается личным, если при записи не выбрана команда.";
  const newLimit = () => setDialog({ type: "limit", id: null });
  const editLimit = canEdit ? (b) => setDialog({ type: "limit", id: b.id }) : null;

  return (
    <>
      <PageHead title="Бюджеты" subtitle={subtitle()}>
        {canEdit && (
          <button type="button" className="btn btn-primary" onClick={newLimit}>
            <span className="btn-plus">
              <Icon name="plus" size={18} />
            </span>
            Новый лимит
          </button>
        )}
      </PageHead>

      <div className="bud-tabs" role="tablist" aria-label="Чьи лимиты">
        {tabs.map((t) => (
          <button
            key={t.id ?? "mine"}
            type="button"
            role="tab"
            aria-selected={t.id === teamId}
            onClick={() => openTab(t.id)}
          >
            <Icon name={t.id ? "people" : "person"} size={18} stroke={2.2} />
            {t.title}
          </button>
        ))}
      </div>

      {loading && (
        <div className="bud-main" aria-busy="true" aria-label="Лимиты загружаются">
          <div className="bud-content">
            <Skeleton height={56} />
            <div className="bud-tiles">
              <Skeleton height={124} />
              <Skeleton height={124} />
              <Skeleton height={124} />
            </div>
            <div className="bud-grid">
              <Skeleton height={236} />
              <Skeleton height={236} />
              <Skeleton height={236} />
            </div>
            <p className="muted bud-loading">Загрузка лимитов…</p>
          </div>
          <div className="bud-aside">
            <Skeleton height={420} />
          </div>
        </div>
      )}

      {error && (
        <section className="card bud-state" role="alert">
          <span className="bud-state-icon" style={{ background: tileVar("sand") }}>
            <Icon name="info" size={30} stroke={2.6} />
          </span>
          <h2 className="bud-state-title">Не удалось загрузить лимиты</h2>
          <p className="muted bud-state-text">{error}</p>
          <button type="button" className="btn bud-submit" onClick={() => setReloadKey((k) => k + 1)}>
            <Icon name="repeat" size={18} stroke={2.4} />
            Повторить
          </button>
        </section>
      )}

      {data && (
        <div className="bud-main">
          <div className="bud-content">
            <div className="bud-hint-line">
              <span className="bud-hint-icon">
                <Icon name={team ? "people" : "person"} size={16} stroke={2.4} />
              </span>
              <span>{hint}</span>
            </div>

            {active.length + upcoming.length + ended.length === 0 ? (
              <section className="card bud-state">
                <span className="bud-state-icon" style={{ background: tileVar("sage") }}>
                  <Icon name="target" size={30} stroke={2.2} />
                </span>
                <h2 className="bud-state-title">{canEdit ? "Лимитов пока нет" : "Лимиты команды задаёт создатель"}</h2>
                <p className="muted bud-state-text">
                  {!canEdit
                    ? "Когда создатель команды добавит лимит, он появится здесь."
                    : team
                      ? "Лимит команды показывает, сколько участники вместе ещё могут потратить по категории."
                      : "Лимит показывает, сколько ещё можно потратить по категории до конца периода."}
                </p>
                {canEdit && (
                  <button type="button" className="btn bud-submit" onClick={newLimit}>
                    <Icon name="plus" size={16} stroke={3} />
                    Новый лимит
                  </button>
                )}
              </section>
            ) : (
              <>
                <div className="bud-tiles">
                  <div className="tile bud-tile" style={{ background: tileVar("fog") }}>
                    <span className="bud-tile-label">Лимит на период</span>
                    <span className="bud-tile-number">
                      <Money value={totals.limit} />
                    </span>
                    <span className="bud-tile-note">
                      {active.length} {plural(active.length, "лимит", "лимита", "лимитов")}
                    </span>
                  </div>
                  <div className="tile bud-tile" style={{ background: tileVar("sand") }}>
                    <span className="bud-tile-label">Потрачено</span>
                    <span className="bud-tile-number">
                      <Money value={totals.spent} />
                    </span>
                    <span className="bud-tile-note">{pct}% от лимитов</span>
                  </div>
                  <div className="tile bud-tile" style={{ background: tileVar("sage") }}>
                    <span className="bud-tile-label">Осталось по лимитам</span>
                    <span className="bud-tile-number">
                      <Money value={totals.remaining} />
                    </span>
                    <span className="bud-tile-note">с учётом превышений</span>
                  </div>
                </div>

                {active.length > 0 && (
                  <div className="bud-grid">
                    {active.map((b) => (
                      <BudgetCard key={b.id} budget={b} userId={user.id} onEdit={editLimit} />
                    ))}
                  </div>
                )}

                {upcoming.length > 0 && (
                  <>
                    <h2 className="section-label">Ещё не начались</h2>
                    <div className="bud-grid">
                      {upcoming.map((b) => (
                        <BudgetCard key={b.id} budget={b} userId={user.id} onEdit={editLimit} />
                      ))}
                    </div>
                  </>
                )}

                {ended.length > 0 && (
                  <>
                    <h2 className="section-label">Завершились</h2>
                    <div className="bud-grid">
                      {ended.map((b) => (
                        <BudgetCard key={b.id} budget={b} userId={user.id} onEdit={editLimit} />
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {team && <TeamTransactionsCard transactions={data.transactions ?? []} userId={user.id} />}
          </div>

          <div className="bud-aside">
            {team ? (
              <TeamCard
                team={team}
                userId={user.id}
                onRename={() => setDialog({ type: "rename" })}
                onRemove={(member) =>
                  setDialog({
                    type: "confirm",
                    title: "Исключить участника?",
                    text: `${member.email} больше не увидит лимиты и расходы команды «${team.title}».`,
                    action: "Исключить",
                    run: () => run(() => removeMember(team.id, member.id), refresh),
                  })
                }
                onLeave={() =>
                  setDialog(
                    team.role === "owner"
                      ? {
                          type: "confirm",
                          title: "Удалить команду?",
                          text: `Команда «${team.title}» и её лимиты будут удалены у всех участников. Отменить удаление будет нельзя.`,
                          action: "Удалить",
                          run: () => run(() => deleteTeam(team.id), () => openTab(null)),
                        }
                      : {
                          type: "confirm",
                          title: "Выйти из команды?",
                          text: `Лимиты и расходы команды «${team.title}» перестанут быть видны.`,
                          action: "Выйти",
                          run: () => run(() => removeMember(team.id, user.id), () => openTab(null)),
                        },
                  )
                }
              />
            ) : (
              <TeamsCard teams={teams} onOpen={openTab} onCreate={() => setDialog({ type: "create" })} onJoin={join} />
            )}
          </div>
        </div>
      )}

      {dialog?.type === "limit" && (!dialog.id || editing) && (
        <LimitDialog
          budget={editing}
          owners={owners}
          owner={canEdit ? teamId : null}
          taken={overview?.budgets.filter((b) => b.status !== "ended").map((b) => b.category) ?? []}
          takenOwner={teamId}
          onSave={saveLimit}
          onClose={() => setDialog(null)}
          onDelete={(budget) =>
            setDialog({
              type: "confirm",
              title: "Удалить лимит?",
              text: `Лимит «${budget.category}» будет удалён. Записи расходов останутся.`,
              action: "Удалить",
              run: () => run(() => deleteBudget(budget.id), refresh),
            })
          }
        />
      )}

      {dialog?.type === "create" && (
        <CreateTeamDialog
          onClose={() => setDialog(null)}
          onCreated={(created) => {
            setDialog(null);
            openTab(created.id);
          }}
        />
      )}

      {dialog?.type === "join" && (
        <JoinDialog
          code={dialog.code}
          error={dialog.error}
          onClose={() => setDialog(null)}
          onJoined={(joined) => {
            setDialog(null);
            openTab(joined.id);
          }}
        />
      )}

      {dialog?.type === "rename" && team && (
        <RenameTeamDialog
          team={team}
          onClose={() => setDialog(null)}
          onRenamed={() => {
            setDialog(null);
            refresh();
          }}
        />
      )}

      {dialog?.type === "confirm" && (
        <ConfirmDialog
          title={dialog.title}
          text={dialog.text}
          confirmLabel={dialog.action}
          onConfirm={dialog.run}
          onClose={() => setDialog(null)}
        />
      )}

      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  );
}
