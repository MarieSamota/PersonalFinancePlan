import { useState } from "react";
import { getErrorMessage } from "../api";
import { Modal } from "./Modal";

export function ConfirmDialog({ title, text, confirmLabel = "Удалить", onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleConfirm() {
    setBusy(true);
    setError(null);
    try {
      const err = await onConfirm();
      if (err) {
        setError(err);
        setBusy(false);
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose} width={480}>
      <p className="muted">{text}</p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Отмена
        </button>
        <button type="button" className="btn btn-danger" disabled={busy} onClick={handleConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
