export function Segmented({ options, value, onChange, wide = false, label }) {
  return (
    <div className={`segmented${wide ? " segmented-wide" : ""}`} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
