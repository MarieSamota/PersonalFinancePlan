export function Progress({ value, height = 10, over = false, label }) {
  const width = Math.max(0, Math.min(100, value));
  return (
    <div
      className="progress"
      style={{ height }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(width)}
      aria-label={label}
    >
      <div
        className={`progress-fill${over ? " over" : ""}`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}
