import { useId, useState } from "react";
import { Dot } from "../../ui/Dot";
import { Icon } from "../../ui/Icon";
import { Money } from "../../ui/Money";
import { categoryColor, teamColor, tileVar } from "../../ui/colors";
import { formatDay, formatDayShort, plural, today } from "../../format";
import { CopyButton } from "./CopyButton";
import { personColor, personName } from "../../ui/people";

function membersText(count) {
  return `${count} ${plural(count, "участник", "участника", "участников")}`;
}

export function TeamsCard({ teams, onOpen, onCreate, onJoin }) {
  const [code, setCode] = useState("");
  const id = useId();

  return (
    <section className="card bud-side">
      <h2 className="bud-side-title">Команды</h2>
      <p className="muted bud-side-text">
        Общие бюджеты с соседями, друзьями или коллегами. Бюджеты и расходы команды видят все её участники.
      </p>
      {teams.length > 0 && (
        <ul className="bud-teams">
          {teams.map((team) => (
            <li key={team.id}>
              <button type="button" className="bud-team-link" onClick={() => onOpen(team.id)}>
                <span className="bud-team-icon" style={{ background: tileVar(teamColor(team.id)) }}>
                  <Icon name="people" size={22} stroke={2.2} />
                </span>
                <span className="bud-team-text">
                  <span className="bud-team-name">{team.title}</span>
                  <span className="bud-team-sub">
                    {membersText(team.membersCount)}, {team.role === "owner" ? "вы создатель" : "вы участник"}
                  </span>
                </span>
                <Icon name="arrow-right" size={18} stroke={2.4} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="btn bud-submit" onClick={onCreate}>
        <Icon name="plus" size={16} stroke={3} />
        Создать команду
      </button>
      <form
        className="bud-join"
        onSubmit={(e) => {
          e.preventDefault();
          onJoin(code);
        }}
      >
        <label className="field-label muted" htmlFor={id}>
          Код приглашения
        </label>
        <div className="bud-join-row">
          <input
            id={id}
            className="input bud-join-input"
            maxLength={6}
            autoComplete="off"
            placeholder="6 символов"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit" className="btn bud-outline">
            Вступить по коду
          </button>
        </div>
      </form>
    </section>
  );
}

export function TeamCard({ team, userId, onRename, onRemove, onLeave }) {
  const owner = team.role === "owner";

  return (
    <section className="card bud-side">
      <div className="bud-team-head">
        <span className="bud-team-icon bud-team-icon-big" style={{ background: tileVar(teamColor(team.id)) }}>
          <Icon name="people" size={26} stroke={2.2} />
        </span>
        <div className="bud-team-text">
          <h2 className="bud-side-title">{team.title}</h2>
          <span className="bud-team-sub">{membersText(team.members.length)}</span>
        </div>
        {owner && onRename && (
          <button
            type="button"
            className="icon-btn"
            aria-label="Переименовать команду"
            title="Переименовать"
            onClick={onRename}
          >
            <Icon name="pen" size={18} stroke={2.4} />
          </button>
        )}
      </div>
      <div className="bud-invite">
        <div>
          <div className="bud-code-label muted">Код приглашения</div>
          <div className="bud-code">{team.inviteCode}</div>
        </div>
        <CopyButton text={team.inviteCode} className="btn bud-copy" />
      </div>
      <div className="bud-members">
        <span className="field-label muted">Участники</span>
        {team.members.map((m) => (
          <div key={m.id} className="bud-member">
            <span className="bud-avatar bud-avatar-big" style={{ background: personColor(m.email) }} aria-hidden="true">
              {m.email[0].toUpperCase()}
              {m.online && <span className="bud-online" />}
            </span>
            <div className="bud-member-text">
              <span className="bud-member-name">
                {m.email}
                {m.id === userId && " (вы)"}
              </span>
              <span className="bud-member-meta">
                {m.role === "owner" && <span className="bud-creator">создатель</span>}
                <span>{m.online ? "в сети" : "не в сети"}</span>
              </span>
            </div>
            {owner && m.role !== "owner" && (
              <button type="button" className="btn btn-secondary bud-kick" onClick={() => onRemove(m)}>
                Исключить
              </button>
            )}
          </div>
        ))}
      </div>
      <p className="bud-rule">
        {owner
          ? "Бюджеты команды создаёт и меняет только создатель. Участники видят бюджеты и записывают в них расходы."
          : "Бюджеты команды задаёт создатель. Участники видят их и записывают в них расходы."}
      </p>
      <button type="button" className="btn bud-leave" onClick={onLeave}>
        <Icon name={owner ? "trash" : "logout"} size={16} stroke={2.2} />
        {owner ? "Удалить команду" : "Выйти из команды"}
      </button>
    </section>
  );
}

export function TeamTransactionsCard({ transactions, userId }) {
  const year = today().slice(0, 4);

  return (
    <section className="card bud-tx-card">
      <div className="card-head">
        <h2 className="card-title">Расходы команды</h2>
        {transactions.length > 0 && (
          <span className="caption muted">
            {transactions.length} {plural(transactions.length, "запись", "записи", "записей")}
          </span>
        )}
      </div>
      {transactions.length === 0 ? (
        <p className="muted bud-tx-empty">Расходов команды пока нет</p>
      ) : (
        <ul className="bud-tx-list">
          {transactions.map((t) => {
            const title = t.description || t.category;
            const date = t.date.slice(0, 4) === year ? formatDayShort(t.date) : formatDay(t.date);
            const author = t.user?.email ? personName(t.user.email) : "";
            return (
              <li key={t.id} className="bud-tx-row">
                <Dot color={categoryColor(t.category)} />
                <div className="bud-tx-text">
                  <span className="bud-tx-title">{title}</span>
                  <span className="bud-tx-meta">
                    {t.description && <span>{t.category}</span>}
                    {author && (
                      <span>
                        {author}
                        {t.userId === userId && " (вы)"}
                      </span>
                    )}
                    <span>{date}</span>
                  </span>
                </div>
                <Money className="bud-tx-sum" value={-Number(t.amount)} sign />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
