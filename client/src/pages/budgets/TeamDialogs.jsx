import { useId, useState } from "react";
import { getErrorMessage } from "../../api";
import { Modal } from "../../ui/Modal";
import { Icon } from "../../ui/Icon";
import { createTeam, joinTeam, updateTeam } from "../../api";
import { CopyButton } from "./CopyButton";

export function CreateTeamDialog({ onCreated, onClose }) {
  const [title, setTitle] = useState("");
  const [team, setTeam] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const id = useId();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Введите название");
      return;
    }
    setSaving(true);
    try {
      const response = await createTeam(title.trim());
      setTeam(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setSaving(false);
  }

  if (team) {
    return (
      <Modal title="Команда создана" onClose={() => onCreated(team)} width={540}>
        <div className="bud-created">
          <span className="bud-created-icon">
            <Icon name="check" size={20} stroke={2.8} />
          </span>
          <span>Команда «{team.title}» создана. Вы её создатель.</span>
        </div>
        <div className="tile bud-code-tile">
          <span className="bud-code-label">Код приглашения</span>
          <span className="bud-code-big">{team.inviteCode}</span>
          <CopyButton text={team.inviteCode} className="btn btn-glass" />
        </div>
        <p className="muted bud-note">
          Код можно передать участникам. Он также всегда есть в карточке команды на вкладке «{team.title}».
        </p>
        <div className="modal-actions">
          <button type="button" className="btn bud-submit" onClick={() => onCreated(team)}>
            Готово
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Новая команда" onClose={onClose} width={540}>
      <form className="bud-form" onSubmit={handleSubmit} noValidate>
        <p className="muted bud-lead">
          Команда – это общие бюджеты с соседями, друзьями или коллегами. Создатель задаёт бюджеты, участники их видят и
          записывают в них расходы.
        </p>
        <div className="field">
          <label className="field-label" htmlFor={id}>
            Название
          </label>
          <input
            id={id}
            className="input bud-team-input"
            maxLength={50}
            autoFocus
            value={title}
            aria-invalid={Boolean(error)}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
          />
          <span className="bud-counter">{title.length} из 50 символов</span>
          {error && (
            <span className="field-error" role="alert">
              {error}
            </span>
          )}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary bud-cancel" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className="btn bud-submit" disabled={saving}>
            {saving ? "Создание…" : "Создать"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function JoinDialog({ code: initialCode, error: initialError, onJoined, onClose }) {
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState(initialError);
  const [saving, setSaving] = useState(false);
  const id = useId();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!code.trim()) {
      setError("Введите код приглашения");
      return;
    }
    setSaving(true);
    try {
      const response = await joinTeam(code.trim().toUpperCase());
      onJoined(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title="Вступить по коду" onClose={onClose} width={540}>
      <form className="bud-form" onSubmit={handleSubmit} noValidate>
        <p className="muted bud-lead">Код выдаёт создатель команды: 6 латинских букв и цифр.</p>
        <div className="field">
          <label className="field-label" htmlFor={id}>
            Код приглашения
          </label>
          <input
            id={id}
            className="input bud-code-input"
            maxLength={6}
            autoComplete="off"
            autoFocus
            value={code}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(e) => {
              setCode(e.target.value);
              setError(null);
            }}
          />
          {error && (
            <span className="field-error" id={`${id}-error`} role="alert">
              {error}
            </span>
          )}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary bud-cancel" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className="btn bud-submit" disabled={saving}>
            {saving ? "Вступление…" : "Вступить"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function RenameTeamDialog({ team, onRenamed, onClose }) {
  const [title, setTitle] = useState(team.title);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const id = useId();

  async function handleSubmit(e) {
    e.preventDefault();
    const next = title.trim();
    if (!next) {
      setError("Введите название");
      return;
    }
    setSaving(true);
    try {
      const response = await updateTeam(team.id, next);
      onRenamed(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title="Переименовать команду" onClose={onClose} width={540}>
      <form className="bud-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label className="field-label" htmlFor={id}>
            Название
          </label>
          <input
            id={id}
            className="input bud-team-input"
            maxLength={50}
            autoFocus
            value={title}
            aria-invalid={Boolean(error)}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
          />
          <span className="bud-counter">{[...title].length} из 50 символов</span>
          {error && (
            <span className="field-error" role="alert">
              {error}
            </span>
          )}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary bud-cancel" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className="btn bud-submit" disabled={saving}>
            {saving ? "Сохранение…" : "Сохранить"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
