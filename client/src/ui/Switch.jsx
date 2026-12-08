export function Switch({ checked, onChange, label, id, className = "" }) {
  return (
    <label className={`switch-row ${className}`.trim()} htmlFor={id}>
      <span className="switch-label">{label}</span>
      <button
        id={id}
        type="button"
        role="switch"
        className="switch"
        aria-checked={Boolean(checked)}
        onClick={() => onChange(!checked)}
      >
        <span className="switch-track">
          <span className="switch-knob" />
        </span>
      </button>
    </label>
  );
}
