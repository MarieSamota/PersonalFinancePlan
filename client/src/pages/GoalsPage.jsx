import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  addContribution,
  createGoal,
  deleteContribution,
  deleteGoal,
  fetchGoals,
  getErrorMessage,
  joinGoal,
  updateContribution,
  updateGoal,
} from "../api";
import { plural } from "../format";
import { useAuth } from "../hooks/useAuth";
import { useNotice } from "../hooks/useNotice";
import { socket } from "../socket";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { COLORS } from "../ui/colors";
import { Icon } from "../ui/Icon";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/PageHead";
import { EmptyState, ErrorState, Skeleton } from "../ui/States";
import { useDebounce } from "./history/useDebounce";
import { GoalAnalytics } from "./goals/GoalAnalytics";
import { Contributions, GoalCard } from "./goals/GoalCard";
import { ContributionDialog, GoalDialog } from "./goals/GoalDialogs";
import { GoalList, JoinForm } from "./goals/GoalList";
import { goalFacts } from "./goals/goalMath";
import { SharedGoal } from "./goals/SharedGoal";
import "./goals/goals.css";

const PAGE_SIZE = 20;

function subtitle(goals, total) {
  const count = total ?? goals.length;
  const shared = goals.filter((g) => g.isShared).length;
  const reached = goals.filter((g) => g.status === "reached").length;
  const parts = [];
  if (shared) parts.push(`${shared} ${plural(shared, "общая", "общие", "общих")}`);
  if (reached) parts.push(`${reached} ${plural(reached, "достигнута", "достигнуты", "достигнуто")}`);
  const text = `${count} ${plural(count, "цель", "цели", "целей")}`;
  return parts.length ? `${text}, из них ${parts.join(", ")}` : text;
}

function freeColor(goals) {
  return COLORS.find((c) => !goals.some((g) => g.color === c)) ?? COLORS[goals.length % COLORS.length];
}

export function GoalsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [goals, setGoals] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [tag, setTag] = useState(null);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useNotice();
  const debouncedSearch = useDebounce(search.trim(), 400);
  const filtered = Boolean(debouncedSearch || status !== "all" || tag);

  useEffect(() => {
    const controller = new AbortController();
    const params = { page, limit: PAGE_SIZE };
    if (debouncedSearch) params.search = debouncedSearch;
    if (status !== "all") params.status = status;
    if (tag) params.tag = tag;

    fetchGoals(params, controller.signal)
      .then((res) => {
        setGoals((prev) => (page > 1 && prev ? [...prev, ...res.data.goals] : res.data.goals));
        setTotal(res.data.total);
        setError(null);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingMore(false);
      });
    return () => controller.abort();
  }, [version, page, debouncedSearch, status, tag]);

  useEffect(() => {
    function onUserChanged({ scope }) {
      if (scope === "goals") {
        setPage(1);
        setVersion((v) => v + 1);
      }
    }
    socket.on("user:changed", onUserChanged);
    return () => socket.off("user:changed", onUserChanged);
  }, []);

  const goal = goals?.find((g) => String(g.id) === id);

  useEffect(() => {
    if (!goals || goal) return;
    if (goals.length) navigate(`/goals/${goals[0].id}`, { replace: true });
    else if (id) navigate("/goals", { replace: true });
  }, [goals, goal, id, navigate]);

  function loadMore() {
    setLoadingMore(true);
    setPage((p) => p + 1);
  }

  function reload() {
    setPage(1);
    setVersion((v) => v + 1);
  }

  function clearFilters() {
    setSearch("");
    setStatus("all");
    setTag(null);
    setPage(1);
  }

  function handleSearch(value) {
    setSearch(value);
    setPage(1);
  }

  function handleStatus(value) {
    setStatus(value);
    setPage(1);
  }

  function toggleTag(nextTag) {
    setTag((prev) => (prev === nextTag ? null : nextTag));
    setPage(1);
  }

  function retry() {
    setError(null);
    setGoals(null);
    reload();
  }

  function closeDialog() {
    setDialog(null);
  }

  function done() {
    setDialog(null);
    reload();
  }

  function replaceGoal(next) {
    setGoals((list) => list.map((g) => (g.id === next.id ? { ...g, ...next } : g)));
  }

  function removeGoal(goalId, text) {
    setGoals((list) => list.filter((g) => g.id !== goalId));
    if (text) setNotice(text);
  }

  async function handleCreate(data) {
    const res = await createGoal(data);
    setGoals((list) => [...list, res.data]);
    setDialog(null);
    navigate(`/goals/${res.data.id}`);
  }

  async function handleJoin(code) {
    const res = await joinGoal(code);
    setGoals((list) => [...list, res.data]);
    navigate(`/goals/${res.data.id}`);
  }

  async function handleDeleteGoal() {
    await deleteGoal(goal.id);
    setGoals((list) => list.filter((g) => g.id !== goal.id));
    done();
  }

  async function handleContribution(data) {
    if (dialog.contribution) await updateContribution(goal.id, dialog.contribution.id, data);
    else await addContribution(goal.id, data);
    done();
  }

  const addButton = (
    <button type="button" className="btn btn-primary" onClick={() => setDialog({ type: "create" })}>
      <span className="btn-plus">
        <Icon name="plus" size={16} stroke={3} />
      </span>
      Новая цель
    </button>
  );

  let content = null;
  if (error) {
    content = (
      <div className="card">
        <ErrorState text={error} onRetry={retry} />
      </div>
    );
  } else if (!goals) {
    content = (
      <div className="gl-layout">
        <div className="gl-aside">
          <Skeleton height={130} />
          <Skeleton height={130} />
          <Skeleton height={130} />
        </div>
        <Skeleton height={560} style={{ flex: "5 1 400px" }} />
        <Skeleton height={420} style={{ flex: "5 1 400px" }} />
      </div>
    );
  } else if (!goals.length && !filtered) {
    content = (
      <div className="gl-layout">
        <div className="card gl-empty">
          <EmptyState title="Целей пока нет">{addButton}</EmptyState>
        </div>
        <div className="gl-aside">
          <JoinForm onJoin={handleJoin} />
        </div>
      </div>
    );
  } else if (!goals.length) {
    content = (
      <div className="gl-layout">
        <GoalList
          goals={goals}
          total={total}
          selectedId={null}
          search={search}
          status={status}
          tag={tag}
          loadingMore={loadingMore}
          onSearch={handleSearch}
          onStatus={handleStatus}
          onClearTag={() => toggleTag(tag)}
          onMore={loadMore}
          onJoin={handleJoin}
        />
        <div className="card gl-empty">
          <EmptyState title="По условиям целей нет">
            <button type="button" className="btn btn-secondary" onClick={clearFilters}>
              Сбросить фильтры
            </button>
          </EmptyState>
        </div>
      </div>
    );
  } else if (goal?.isShared) {
    content = (
      <div className="gl-layout">
        <GoalList
          goals={goals}
          total={total}
          selectedId={goal.id}
          search={search}
          status={status}
          tag={tag}
          loadingMore={loadingMore}
          onSearch={handleSearch}
          onStatus={handleStatus}
          onClearTag={() => toggleTag(tag)}
          onMore={loadMore}
          onJoin={handleJoin}
        />
        <SharedGoal
          key={goal.id}
          goalId={goal.id}
          onChange={replaceGoal}
          onRemoved={(text) => removeGoal(goal.id, text)}
          onTagClick={toggleTag}
          activeTag={tag}
        />
      </div>
    );
  } else if (goal) {
    const facts = goalFacts(goal);
    content = (
      <div className="gl-layout">
        <GoalList
          goals={goals}
          total={total}
          selectedId={goal.id}
          search={search}
          status={status}
          tag={tag}
          loadingMore={loadingMore}
          onSearch={handleSearch}
          onStatus={handleStatus}
          onClearTag={() => toggleTag(tag)}
          onMore={loadMore}
          onJoin={handleJoin}
        />
        <GoalAnalytics key={goal.id} goal={goal} facts={facts} />
        <div className="gl-right">
          <GoalCard
            key={goal.id}
            goal={goal}
            facts={facts}
            onEdit={() => setDialog({ type: "edit" })}
            onContribute={() => setDialog({ type: "contribution" })}
            onTagsChange={reload}
            onTagClick={toggleTag}
            activeTag={tag}
          />
          <Contributions
            goal={goal}
            userId={user.id}
            onEdit={(contribution) => setDialog({ type: "contribution", contribution })}
            onDelete={(contribution) => setDialog({ type: "deleteContribution", contribution })}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHead title="Цели" subtitle={goals?.length ? subtitle(goals, total) : null}>
        {addButton}
      </PageHead>
      {content}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {dialog?.type === "create" && (
        <GoalDialog defaultColor={freeColor(goals ?? [])} onSubmit={handleCreate} onClose={closeDialog} />
      )}
      {dialog?.type === "edit" && goal && (
        <GoalDialog
          goal={goal}
          onSubmit={(data) => updateGoal(goal.id, data).then(done)}
          onDelete={() => setDialog({ type: "deleteGoal" })}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "deleteGoal" && goal && (
        <ConfirmDialog
          title="Удалить цель?"
          text={`Цель «${goal.title}» и все её пополнения будут удалены.`}
          onConfirm={handleDeleteGoal}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "contribution" && goal && (
        <ContributionDialog
          goal={goal}
          contribution={dialog.contribution}
          onSubmit={handleContribution}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "deleteContribution" && goal && (
        <ConfirmDialog
          title={goal.kind === "debt" ? "Удалить платёж?" : "Удалить пополнение?"}
          text={
            <>
              {goal.kind === "debt" ? "Платёж" : "Пополнение"} на <Money value={dialog.contribution.amount} />{" "}
              будет {goal.kind === "debt" ? "удалён" : "удалено"} из цели «{goal.title}».
            </>
          }
          onConfirm={() => deleteContribution(goal.id, dialog.contribution.id).then(done)}
          onClose={closeDialog}
        />
      )}
    </>
  );
}
