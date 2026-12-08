import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchBudgets, fetchItems, getErrorMessage } from "../api";
import { getHomeSnapshot, invalidateHomeScope, patchHomeCache } from "../homeCache";
import { daysLeftInMonth, monthTitle, parseDay, plural, today } from "../format";
import { useAuth } from "../hooks/useAuth";
import { socket } from "../socket";
import { Icon } from "../ui/Icon";
import { PageHead } from "../ui/PageHead";
import { ErrorState } from "../ui/States";
import { BalanceTile } from "./home/BalanceTile";
import { BudgetsCard } from "./home/BudgetsCard";
import { DailySpending } from "./home/DailySpending";
import { HomeSkeleton } from "./home/HomeSkeleton";
import { UpcomingCard } from "./home/UpcomingCard";
import "./home/home.css";

function monthTotal(items, month, type) {
  return items
    .filter((item) => item.type === type && item.date.startsWith(month))
    .reduce((sum, item) => sum + Number(item.amount), 0);
}

async function syncHome(userId, need, signal) {
  const patch = {};
  const tasks = [];

  if (need.items) {
    tasks.push(
      fetchItems("", signal).then((res) => {
        patch.items = res.data;
        patchHomeCache(userId, { items: res.data });
      }),
    );
  }

  if (need.budgets) {
    tasks.push(
      fetchBudgets(null, signal).then((res) => {
        patch.budgets = res.data;
        patchHomeCache(userId, { budgets: res.data });
      }),
    );
  }

  await Promise.all(tasks);
  return patch;
}

export function HomePage() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [attempt, setAttempt] = useState(0);
  const [quiet, setQuiet] = useState(0);
  const [data, setData] = useState(() => {
    const snap = getHomeSnapshot(userId);
    return snap ? { status: "ready", ...snap.data } : { status: "loading" };
  });
  const statusRef = useRef(data.status);

  useEffect(() => {
    statusRef.current = data.status;
  }, [data.status]);

  useEffect(() => {
    const snap = getHomeSnapshot(userId);
    const need = snap ? snap.dirty : { items: true, budgets: true };
    if (!need.items && !need.budgets) return undefined;

    const controller = new AbortController();
    syncHome(userId, need, controller.signal)
      .then((patch) => {
        setData((prev) => {
          const base = prev.status === "ready" ? prev : getHomeSnapshot(userId)?.data ?? {};
          return { status: "ready", ...base, ...patch };
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (statusRef.current !== "ready") {
          setData({ status: "error", error: getErrorMessage(err) });
        }
      });
    return () => controller.abort();
  }, [userId, attempt, quiet]);

  useEffect(() => {
    function onUserChanged(payload) {
      const scope = payload?.scope ?? "all";
      if (scope === "goals") return;
      invalidateHomeScope(scope);
      setQuiet((q) => q + 1);
    }
    socket.on("user:changed", onUserChanged);
    return () => {
      socket.off("user:changed", onUserChanged);
    };
  }, []);

  const retry = () => {
    invalidateHomeScope("all");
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

      {data.status === "loading" && <HomeSkeleton />}

      {data.status === "error" && <ErrorState text={data.error} onRetry={retry} />}

      {data.status === "ready" && (
        <div className="home-ready">
          <div className="home-row">
            <BalanceTile
              income={monthTotal(data.items, month, "income")}
              expense={monthTotal(data.items, month, "expense")}
              totals={data.budgets.totals}
            />
            <div className="home-side">
              <div className="home-row">
                <BudgetsCard budgets={data.budgets.budgets} />
                <UpcomingCard items={data.items} day={day} />
              </div>
              <div className="home-row">
                <DailySpending items={data.items} day={day} />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
