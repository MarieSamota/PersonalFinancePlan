import { formatDay, plural } from "../../format";
import { useCopy } from "../../hooks/useCopy";
import { Icon } from "../../ui/Icon";
import { Money } from "../../ui/Money";
import { Progress } from "../../ui/Progress";
import { Tags } from "./GoalCard";
import { personColor, personName } from "../../ui/people";
import { goalText, goalVars } from "./goalMath";

function sum(list, pick) {
  return list.reduce((total, x) => total + (pick(x) ?? 0), 0);
}

function CodeButton({ code }) {
  const { copied, copy } = useCopy();

  return (
    <button
      type="button"
      className="gl-code"
      onClick={() => copy(code)}
      aria-label={copied ? `Код ${code} скопирован` : `Скопировать код приглашения ${code}`}
      title="Скопировать код приглашения"
    >
      {code}
      <Icon name={copied ? "check" : "copy"} size={16} stroke={2.4} />
    </button>
  );
}

export function Avatar({ email, online }) {
  return (
    <span className="gl-avatar" style={{ background: personColor(email) }} aria-hidden="true">
      {personName(email).charAt(0)}
      {online !== undefined && <span className={online ? "gl-presence on" : "gl-presence"} />}
    </span>
  );
}

export function SharedCard({ goal, userId, onEdit, onLeave, onContribute, onTagsChange, onTagClick, activeTag }) {
  const text = goalText(goal);
  const isOwner = goal.userId === userId;
  const owner = goal.members.find((m) => m.role === "owner");
  const count = goal.members.length;
  const money = sum(goal.contributions, (c) => c.amount);
  const purchases = sum(goal.items, (i) => i.boughtAmount);
  const left = Math.max(0, goal.targetAmount - goal.savedAmount);

  return (
    <section className="tile gl-card" style={goalVars(goal)}>
      <div className="gl-card-head">
        <div>
          <h2 className="gl-card-title">{goal.title}</h2>
          <p className="gl-card-sub">
            {count} {plural(count, "участник", "участника", "участников")}
            {owner && `, создатель ${personName(owner.email)}`}
          </p>
        </div>
        <div className="gl-card-tools">
          <CodeButton code={goal.inviteCode} />
          {isOwner ? (
            <button
              type="button"
              className="icon-btn"
              aria-label="Изменить цель"
              title="Изменить"
              onClick={onEdit}
            >
              <Icon name="pen" size={18} stroke={2.4} />
            </button>
          ) : (
            <button
              type="button"
              className="icon-btn"
              aria-label="Выйти из цели"
              title="Выйти из цели"
              onClick={onLeave}
            >
              <Icon name="logout" size={18} stroke={2.4} />
            </button>
          )}
        </div>
      </div>
      <ul className="gl-members" aria-label="Участники">
        {goal.members.map((m) => (
          <li key={m.id} className="gl-member">
            <Avatar email={m.email} online={m.online} />
            {personName(m.email)}
            <span className="visually-hidden">{m.online ? ", в сети" : ", не в сети"}</span>
          </li>
        ))}
      </ul>
      {isOwner && <Tags goal={goal} onChange={onTagsChange} onTagClick={onTagClick} activeTag={activeTag} />}
      {!isOwner && goal.tags.length > 0 && (
        <div className="gl-tag-list">
          {goal.tags.map((tag) =>
            onTagClick ? (
              <button
                key={tag}
                type="button"
                className={activeTag === tag ? "gl-tag gl-tag-static active" : "gl-tag gl-tag-static"}
                aria-pressed={activeTag === tag}
                onClick={() => onTagClick(tag)}
              >
                #{tag}
              </button>
            ) : (
              <span key={tag} className="gl-tag gl-tag-static">
                #{tag}
              </span>
            ),
          )}
        </div>
      )}
      <div className="gl-card-numbers">
        <span className="gl-card-percent">{Math.floor(goal.progress)}%</span>
        <span className="gl-card-sum money">
          <Money value={goal.savedAmount} currency={false} /> из <Money value={goal.targetAmount} />
        </span>
      </div>
      <Progress value={goal.progress} height={14} label="Прогресс цели" />
      <p className="gl-split">
        Деньгами <Money value={money} />, покупками <Money value={purchases} />
      </p>
      <div className="gl-card-facts">
        <div className="glass">
          <div className="caption">Срок</div>
          <div className="gl-card-fact">{goal.deadline ? formatDay(goal.deadline) : "Не задан"}</div>
        </div>
        <div className="glass">
          <div className="caption">{text.left}</div>
          <div className="gl-card-fact">
            <Money value={left} />
          </div>
        </div>
      </div>
      <button type="button" className="btn gl-btn-dark" onClick={onContribute}>
        {text.pay}
      </button>
    </section>
  );
}

export function Contributors({ goal }) {
  const max = Math.max(...goal.contributors.map((c) => c.total), 0);
  const payments = goal.contributions.length;
  const bought = goal.items.filter((i) => i.boughtAmount !== null).length;
  const debt = goal.kind === "debt";

  return (
    <section className="card">
      <div className="card-head">
        <h3 className="card-title">Кто сколько внёс</h3>
        <span className="caption muted">
          {payments}{" "}
          {debt
            ? plural(payments, "платёж", "платежа", "платежей")
            : plural(payments, "пополнение", "пополнения", "пополнений")}
          , {bought} {plural(bought, "покупка", "покупки", "покупок")}
        </span>
      </div>
      {goal.contributors.map((c) => {
        const name = personName(c.email);
        return (
          <div key={c.userId} className="gl-share">
            <Avatar email={c.email} />
            <div className="gl-share-body">
              <div className="gl-share-top">
                <span>{name}</span>
                <Money value={c.total} />
              </div>
              <Progress value={max ? (c.total / max) * 100 : 0} height={8} label={`Доля: ${name}`} />
              <span className="caption muted">
                {c.money > 0 && (
                  <>
                    деньгами <Money value={c.money} />
                  </>
                )}
                {c.money > 0 && c.purchases > 0 && ", "}
                {c.purchases > 0 && (
                  <>
                    покупками <Money value={c.purchases} />
                  </>
                )}
                {c.total === 0 && "пока ничего"}
              </span>
            </div>
          </div>
        );
      })}
    </section>
  );
}
