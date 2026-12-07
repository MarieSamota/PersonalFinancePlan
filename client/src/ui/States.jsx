import { Icon } from "./Icon";

export function EmptyState({ title, text, children }) {
  return (
    <div className="state">
      <p className="state-title">{title}</p>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

export function ErrorState({ text, onRetry }) {
  return (
    <div className="state" role="alert">
      <p className="state-title">{text}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          <Icon name="repeat" />
          Повторить
        </button>
      )}
    </div>
  );
}

export function Skeleton({ height = 120, style }) {
  return <div className="skeleton" style={{ minHeight: height, ...style }} aria-hidden="true" />;
}
