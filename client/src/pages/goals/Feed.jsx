import { useEffect, useRef, useState } from "react";
import { dayOf, formatTime, today } from "../../format";
import { socket } from "../../socket";
import { Icon } from "../../ui/Icon";
import { personName } from "../../ui/people";
import { dayLabel, goalVars } from "./goalMath";

function stamp(value) {
  const day = dayOf(value);
  const time = formatTime(value);
  return day === today() ? time : `${dayLabel(day)}, ${time}`;
}

function EventPill({ message }) {
  const buy = message.text.startsWith("Куплено");
  const text = message.text.charAt(0).toLowerCase() + message.text.slice(1);
  return (
    <div className={buy ? "gl-event buy" : "gl-event"}>
      <span className="gl-event-icon" aria-hidden="true">
        <Icon name={buy ? "bag" : "plus"} size={14} stroke={2.6} />
      </span>
      {personName(message.email)}: {text}
    </div>
  );
}

function Message({ message, mine }) {
  return (
    <div className={mine ? "gl-msg mine" : "gl-msg"}>
      <span className="gl-msg-meta">
        {personName(message.email)}, {stamp(message.createdAt)}
      </span>
      <p className="gl-msg-text">{message.text}</p>
    </div>
  );
}

function SendForm({ goalId }) {
  const [text, setText] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const lastTyping = useRef(0);

  function handleChange(e) {
    setText(e.target.value);
    setError(null);
    const now = Date.now();
    if (now - lastTyping.current > 2000) {
      lastTyping.current = now;
      socket.emit("goal:typing", { goalId });
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setBusy(true);
    socket.timeout(5000).emit("goal:message", { goalId, text: value }, (err, res) => {
      setBusy(false);
      if (err) setError("Нет соединения с сервером");
      else if (res?.error) setError(res.error);
      else setText("");
    });
  }

  return (
    <>
      <form className="gl-send" onSubmit={handleSubmit}>
        <input
          className="input gl-send-input"
          value={text}
          onChange={handleChange}
          placeholder="Написать участникам"
          aria-label="Сообщение участникам"
          maxLength={500}
          autoComplete="off"
        />
        <button type="submit" className="gl-round" aria-label="Отправить" disabled={busy}>
          <Icon name="send" size={20} stroke={2.4} />
        </button>
      </form>
      {error && <span className="field-error">{error}</span>}
    </>
  );
}

export function Feed({ goal, userId, messages, hasMore, error, typing, onMore }) {
  const listRef = useRef(null);
  const lastId = messages.at(-1)?.id;
  const online = goal.members.filter((m) => m.online).length;

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId]);

  return (
    <section className="card gl-feed" style={goalVars(goal)}>
      <div className="gl-feed-head">
        <h3 className="card-title">Лента</h3>
        {online > 0 && (
          <span className="gl-online">
            <span className="online-dot" aria-hidden="true" />
            {online} в сети
          </span>
        )}
      </div>
      <div className="gl-feed-box">
        <div className="gl-feed-list" ref={listRef} role="log" aria-label="Лента цели">
          {hasMore && (
            <button type="button" className="btn btn-secondary gl-more" onClick={onMore}>
              Показать раньше
            </button>
          )}
          {error && <p className="form-error gl-feed-note">{error}</p>}
          {messages.length === 0 && <p className="muted gl-feed-note">Сообщений пока нет</p>}
          {messages.map((m) =>
            m.type === "event" ? (
              <EventPill key={m.id} message={m} />
            ) : (
              <Message key={m.id} message={m} mine={m.userId === userId} />
            ),
          )}
        </div>
      </div>
      <p className="gl-typing" aria-live="polite">
        {typing && `${typing.name} печатает…`}
      </p>
      <SendForm goalId={goal.id} />
    </section>
  );
}
