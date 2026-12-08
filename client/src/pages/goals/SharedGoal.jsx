import { useEffect, useEffectEvent, useState } from "react";
import {
  addContribution,
  deleteContribution,
  deleteGoal,
  deleteGoalItem,
  fetchGoal,
  fetchMessages,
  getErrorMessage,
  leaveGoal,
  updateContribution,
  updateGoal,
} from "../../api";
import { useAuth } from "../../hooks/useAuth";
import { socket } from "../../socket";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { Money } from "../../ui/Money";
import { ErrorState, Skeleton } from "../../ui/States";
import { Feed } from "./Feed";
import { Contributions } from "./GoalCard";
import { ContributionDialog, GoalDialog } from "./GoalDialogs";
import { personName } from "../../ui/people";
import { Contributors, SharedCard } from "./SharedCard";
import { Shopping } from "./Shopping";

function merge(a, b) {
  const map = new Map();
  for (const m of [...a, ...b]) map.set(m.id, m);
  return [...map.values()].sort((x, y) => x.id - y.id);
}

export function SharedGoal({ goalId, onChange, onRemoved, onTagClick, activeTag }) {
  const { user } = useAuth();
  const [goal, setGoal] = useState(null);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [feedError, setFeedError] = useState(null);
  const [typing, setTyping] = useState(null);
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([fetchGoal(goalId, controller.signal), fetchMessages(goalId, undefined, controller.signal)])
      .then(([goalRes, feedRes]) => {
        setGoal(goalRes.data);
        setMessages((list) => merge(feedRes.data.messages, list));
        setHasMore(feedRes.data.hasMore);
        setError(null);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(getErrorMessage(err));
      });
    return () => controller.abort();
  }, [goalId, version]);

  const handleUpdated = useEffectEvent((next) => {
    setGoal(next);
    onChange(next);
  });

  const handleDeleted = useEffectEvent((userId) => {
    onRemoved(userId !== user.id ? `Создатель удалил цель «${goal?.title ?? ""}»` : null);
  });

  const handleLeft = useEffectEvent(() => {
    onRemoved(null);
  });

  useEffect(() => {
    let timer = null;
    function open() {
      socket.emit("goal:open", { goalId });
    }
    function onUpdated(payload) {
      if (payload.goal.id === goalId) handleUpdated(payload.goal);
    }
    function onDeleted(payload) {
      if (payload.goalId === goalId) handleDeleted(payload.userId);
    }
    function onLeft(payload) {
      if (payload.goalId === goalId) handleLeft();
    }
    function onMessage(message) {
      if (message.goalId !== goalId) return;
      setMessages((list) => merge(list, [message]));
      setTyping((t) => (t?.userId === message.userId ? null : t));
    }
    function onTyping(payload) {
      if (payload.goalId !== goalId) return;
      setTyping({ userId: payload.userId, name: personName(payload.email) });
      clearTimeout(timer);
      timer = setTimeout(() => setTyping(null), 3000);
    }
    function presence(online) {
      return ({ userId }) =>
        setGoal(
          (g) => g && { ...g, members: g.members.map((m) => (m.id === userId ? { ...m, online } : m)) },
        );
    }
    const onOnline = presence(true);
    const onOffline = presence(false);

    socket.on("connect", open);
    socket.on("goal:updated", onUpdated);
    socket.on("goal:deleted", onDeleted);
    socket.on("goal:left", onLeft);
    socket.on("goal:message", onMessage);
    socket.on("goal:typing", onTyping);
    socket.on("goal:online", onOnline);
    socket.on("goal:offline", onOffline);
    open();
    return () => {
      socket.emit("goal:close", { goalId });
      socket.off("connect", open);
      socket.off("goal:updated", onUpdated);
      socket.off("goal:deleted", onDeleted);
      socket.off("goal:left", onLeft);
      socket.off("goal:message", onMessage);
      socket.off("goal:typing", onTyping);
      socket.off("goal:online", onOnline);
      socket.off("goal:offline", onOffline);
      clearTimeout(timer);
    };
  }, [goalId]);

  function apply(next) {
    setGoal(next);
    onChange(next);
  }

  function done(res) {
    apply(res.data);
    setDialog(null);
  }

  function closeDialog() {
    setDialog(null);
  }

  function loadMore() {
    setFeedError(null);
    fetchMessages(goalId, messages[0]?.id)
      .then((res) => {
        setMessages((list) => merge(res.data.messages, list));
        setHasMore(res.data.hasMore);
      })
      .catch((err) => setFeedError(getErrorMessage(err)));
  }

  function retry() {
    setError(null);
    setGoal(null);
    setVersion((v) => v + 1);
  }

  if (error) {
    return (
      <div className="card gl-center">
        <ErrorState text={error} onRetry={retry} />
      </div>
    );
  }

  if (!goal) {
    return (
      <>
        <div className="gl-center">
          <Skeleton height={380} />
          <Skeleton height={64} />
          <Skeleton height={64} />
          <Skeleton height={64} />
        </div>
        <div className="gl-side">
          <Skeleton height={520} />
        </div>
      </>
    );
  }

  return (
    <>
      <div className="gl-center">
        <SharedCard
          goal={goal}
          userId={user.id}
          onEdit={() => setDialog({ type: "edit" })}
          onLeave={() => setDialog({ type: "leave" })}
          onContribute={() => setDialog({ type: "contribution" })}
          onTagsChange={apply}
          onTagClick={onTagClick}
          activeTag={activeTag}
        />
        <Contributors goal={goal} />
        <Contributions
          goal={goal}
          userId={user.id}
          onEdit={(contribution) => setDialog({ type: "contribution", contribution })}
          onDelete={(contribution) => setDialog({ type: "deleteContribution", contribution })}
        />
        <Shopping
          goal={goal}
          userId={user.id}
          onChange={apply}
          onDelete={(item) => setDialog({ type: "deleteItem", item })}
        />
      </div>
      <div className="gl-side">
        <Feed
          goal={goal}
          userId={user.id}
          messages={messages}
          hasMore={hasMore}
          error={feedError}
          typing={typing}
          onMore={loadMore}
        />
      </div>
      {dialog?.type === "edit" && (
        <GoalDialog
          goal={goal}
          onSubmit={(data) => updateGoal(goal.id, data).then(done)}
          onDelete={() => setDialog({ type: "deleteGoal" })}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "deleteGoal" && (
        <ConfirmDialog
          title="Удалить цель?"
          text={`Цель «${goal.title}» со списком покупок, пополнениями и лентой будет удалена у всех участников.`}
          onConfirm={() => deleteGoal(goal.id).then(() => onRemoved(null))}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "leave" && (
        <ConfirmDialog
          title="Выйти из цели?"
          text={`Цель «${goal.title}» пропадёт из списка. Вернуться можно по коду приглашения.`}
          confirmLabel="Выйти"
          onConfirm={() => leaveGoal(goal.id).then(() => onRemoved(null))}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "contribution" && (
        <ContributionDialog
          goal={goal}
          contribution={dialog.contribution}
          onSubmit={(data) =>
            (dialog.contribution
              ? updateContribution(goal.id, dialog.contribution.id, data)
              : addContribution(goal.id, data)
            ).then(done)
          }
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "deleteContribution" && (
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
      {dialog?.type === "deleteItem" && (
        <ConfirmDialog
          title="Удалить из списка?"
          text={`«${dialog.item.title}» будет удалено из списка «Что купить».`}
          onConfirm={() => deleteGoalItem(goal.id, dialog.item.id).then(done)}
          onClose={closeDialog}
        />
      )}
    </>
  );
}
