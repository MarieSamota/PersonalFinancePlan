import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { socket } from "../../socket";
import { Money } from "../../ui/Money";
import { accentVar, goalColor, tileVar } from "../../ui/colors";

const AVATAR_COLORS = ["fog", "sage", "moss", "stone"];
const MAX_AVATARS = 5;

export function SharedGoalCard({ goal }) {
  const { user } = useAuth();
  const [online, setOnline] = useState(
    () => new Set(goal.members.filter((member) => member.online).map((member) => member.id)),
  );

  useEffect(() => {
    const ids = new Set(goal.members.map((member) => member.id));
    const open = () => socket.emit("goal:open", { goalId: goal.id });
    const change = (isOnline) => ({ userId }) => {
      if (!ids.has(userId)) return;
      setOnline((current) => {
        const next = new Set(current);
        if (isOnline) next.add(userId);
        else next.delete(userId);
        return next;
      });
    };
    const handleOnline = change(true);
    const handleOffline = change(false);
    if (socket.connected) open();
    socket.on("connect", open);
    socket.on("goal:online", handleOnline);
    socket.on("goal:offline", handleOffline);
    return () => {
      socket.off("connect", open);
      socket.off("goal:online", handleOnline);
      socket.off("goal:offline", handleOffline);
      socket.emit("goal:close", { goalId: goal.id });
    };
  }, [goal]);

  const onlineCount = goal.members.filter(
    (member) => member.id === user?.id || online.has(member.id),
  ).length;
  const shown = goal.members.slice(0, MAX_AVATARS);
  const hidden = goal.members.length - shown.length;
  const progress = Math.max(0, Math.min(100, Number(goal.progress)));
  const background = tileVar(goalColor(goal));

  return (
    <section className="tile home-shared" style={{ background, "--home-shared-bg": background }}>
      <div className="card-head home-head">
        <h2 className="card-title">Общая цель</h2>
        <Link className="card-link home-link" to={`/goals/${goal.id}`}>
          Открыть
        </Link>
      </div>
      <div className="home-shared-line">
        <p className="home-shared-title">{goal.title}</p>
        <span className="home-shared-online">
          <span className="online-dot" aria-hidden="true" />
          {onlineCount} в сети
        </span>
      </div>
      <ul className="home-avatars" aria-label="Участники">
        {shown.map((member, index) => (
          <li
            key={member.id}
            className="home-avatar"
            style={{ background: accentVar(AVATAR_COLORS[index % AVATAR_COLORS.length]) }}
            title={member.email}
          >
            <span aria-hidden="true">{member.email[0].toUpperCase()}</span>
            <span className="visually-hidden">{member.email}</span>
          </li>
        ))}
        {hidden > 0 && <li className="home-avatar home-avatar-more">+{hidden}</li>}
      </ul>
      <div className="glass home-shared-sum">
        <span>Собрано {progress}%</span>
        <Money value={goal.savedAmount} />
      </div>
    </section>
  );
}
