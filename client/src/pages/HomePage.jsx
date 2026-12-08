import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchBudgets, fetchGoal, fetchGoals, fetchItems, getErrorMessage } from "../api";
import { daysLeftInMonth, monthTitle, parseDay, plural, today } from "../format";
import { socket } from "../socket";
import { Icon } from "../ui/Icon";
import { PageHead } from "../ui/PageHead";
import { ErrorState, Skeleton } from "../ui/States";
import { BalanceTile } from "./home/BalanceTile";
import { BudgetsCard } from "./home/BudgetsCard";
import { DailySpending } from "./home/DailySpending";
import { GoalCard } from "./home/GoalCard";
import { nearestGoal } from "./home/goals";
import { RecentRecords } from "./home/RecentRecords";
import { SharedGoalCard } from "./home/SharedGoalCard";
import { UpcomingCard } from "./home/UpcomingCard";
import "./home/home.css";

function monthTotal(items, month, type) {
  return items
    .filter((item) => item.type === type && item.date.startsWith(month))
    .reduce((sum, item) => sum + Number(item.amount), 0);
}

async function loadHome(signal) {
  const [items, goals, budgets] = await Promise.all([
    fetchItems("", signal),
    fetchGoals({ limit: 50 }, signal),
    fetchBudgets(null, signal),
  ]);
  const shared = nearestGoal(goals.data.goals.filter((goal) => goal.isShared));
  const sharedGoal = shared ? (await fetchGoal(shared.id, signal)).data : null;
  return {
    items: items.data,
    goals: goals.data.goals.filter((goal) => !goal.isShared),
    budgets: budgets.data,
    sharedGoal,
  };
}

export function HomePage() {
  const [attempt, setAttempt] = useState(0);
  const [quiet, setQuiet] = useState(0);
  const [data, setData] = useState({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    loadHome(controller.signal)
      .then((result) => setData({ status: "ready", ...result }))
      .catch((err) => {
        if (!controller.signal.aborted) setData({ status: "error", error: getErrorMessage(err) });
      });
    return () => controller.abort();
  }, [attempt, quiet]);

  useEffect(() => {
    function refresh() {
      setQuiet((q) => q + 1);
    }
    function onGoalUpdated(payload) {
      setData((prev) => {
        if (prev.status !== "ready" || prev.sharedGoal?.id !== payload.goal.id) return prev;
        return { ...prev, sharedGoal: { ...prev.sharedGoal, ...payload.goal } };
      });
    }
    function onGoalGone({ goalId }) {
      setData((prev) => {
        if (prev.status !== "ready") return prev;
        if (prev.sharedGoal?.id === goalId || prev.goals.some((g) => g.id === goalId)) {
          refresh();
        }
        return prev;
      });
    }
    socket.on("goal:updated", onGoalUpdated);
    socket.on("goal:deleted", onGoalGone);
    socket.on("goal:left", onGoalGone);
    socket.on("user:changed", refresh);
    return () => {
      socket.off("goal:updated", onGoalUpdated);
      socket.off("goal:deleted", onGoalGone);
      socket.off("goal:left", onGoalGone);
      socket.off("user:changed", refresh);
    };
  }, []);

  const retry = () => {
    setData({ status: "loading" });
    setAttempt((value) => value + 1);
  };

  const day = today();
  const date = parseDay(day);
  const daysLeft = daysLeftInMonth(day);
  const subtitle =
    daysLeft > 1
      ? `До конца месяца ${daysLeft} ${plural(daysLeft, "день", "дня", "дней")}`
      : "Последний день месяца";
  const month = day.slice(0, 7);

  return (
    <>
      <PageHead title={monthTitle(date.getFullYear(), date.getMonth())} subtitle={subtitle}>
        <Link to="/history?new=1" className="btn btn-primary">
          <span className="btn-plus">
            <Icon name="plus" size={16} stroke={3} />
          </span>
          Новая запись
        </Link>
      </PageHead>

      {data.status === "loading" && (
        <>
          <div className="home-row">
            <Skeleton height={500} style={{ flex: "5 1 400px" }} />
            <Skeleton height={500} style={{ flex: "7 1 540px" }} />
          </div>
          <div className="home-row">
            <Skeleton height={400} style={{ flex: "8 1 540px" }} />
            <Skeleton height={400} style={{ flex: "4 1 300px" }} />
          </div>
        </>
      )}

      {data.status === "error" && <ErrorState text={data.error} onRetry={retry} />}

      {data.status === "ready" && (
        <>
          <div className="home-row">
            <BalanceTile
              income={monthTotal(data.items, month, "income")}
              expense={monthTotal(data.items, month, "expense")}
              totals={data.budgets.totals}
            />
            <div className="home-side">
              <div className="home-row">
                <BudgetsCard budgets={data.budgets.budgets} />
                <GoalCard goals={data.goals} />
              </div>
              <div className="home-row">
                <DailySpending items={data.items} day={day} />
                {data.sharedGoal && <SharedGoalCard goal={data.sharedGoal} />}
              </div>
            </div>
          </div>
          <div className="home-row">
            <RecentRecords items={data.items} day={day} />
            <UpcomingCard items={data.items} day={day} />
          </div>
        </>
      )}
    </>
  );
}
