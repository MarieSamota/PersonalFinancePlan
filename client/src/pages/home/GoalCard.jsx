import { Link } from "react-router-dom";
import { Money } from "../../ui/Money";
import { EmptyState } from "../../ui/States";
import { accentVar, goalColor, tileVar } from "../../ui/colors";
import { nearestGoal } from "./goals";

const RING = 2 * Math.PI * 52;

export function GoalCard({ goals }) {
  const goal = nearestGoal(goals);

  if (!goal) {
    return (
      <section className="card home-goal-empty">
        <div className="card-head home-head">
          <h2 className="card-title">Цель</h2>
          <Link className="card-link home-link" to="/goals">
            Все цели
          </Link>
        </div>
        <EmptyState title={goals.length ? "Активных целей нет" : "Целей пока нет"} />
      </section>
    );
  }

  const color = goalColor(goal);
  const progress = Math.max(0, Math.min(100, Number(goal.progress)));
  return (
    <section
      className="tile home-goal"
      style={{ background: tileVar(color), "--home-ring": accentVar(color) }}
    >
      <div className="card-head home-head">
        <h2 className="card-title">Цель</h2>
        <Link className="card-link home-link" to="/goals">
          Все цели
        </Link>
      </div>
      <svg
        className="home-ring"
        width="130"
        height="130"
        viewBox="0 0 140 140"
        role="img"
        aria-label={`${goal.title}: накоплено ${progress}%`}
      >
        <circle className="home-ring-track" cx="70" cy="70" r="52" />
        {progress > 0 && (
          <circle
            className="home-ring-fill"
            cx="70"
            cy="70"
            r="52"
            transform="rotate(-90 70 70)"
            strokeDasharray={`${(RING * progress) / 100} 400`}
          />
        )}
        <text className="home-ring-text" x="70" y="80" textAnchor="middle">
          {progress}%
        </text>
      </svg>
      <p className="home-goal-title">{goal.title}</p>
      <p className="home-goal-sum">
        <Money value={goal.savedAmount} currency={false} /> из{" "}
        <Money value={goal.targetAmount} currency={false} />
      </p>
    </section>
  );
}
