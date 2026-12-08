import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";

export function Select({
  id,
  value,
  onChange,
  options,
  placeholder = "Выберите",
  ariaLabel,
  ariaLabelledby,
  searchable,
  searchPlaceholder = "Поиск…",
  className = "",
  invalid = false,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef(null);
  const listId = useId();
  const showSearch = searchable ?? options.length >= 6;
  const selected = options.find((o) => o.value === value);
  const term = query.trim().toLowerCase();
  const visible = term ? options.filter((o) => o.label.toLowerCase().includes(term)) : options;

  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    function onKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggle() {
    if (disabled) return;
    setOpen((prev) => {
      if (!prev) setQuery("");
      return !prev;
    });
  }

  function choose(next) {
    onChange(next);
    setOpen(false);
    setQuery("");
  }

  return (
    <div ref={rootRef} className={`select ${className}`.trim()}>
      <button
        id={id}
        type="button"
        className="select-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onClick={toggle}
      >
        {selected?.icon && <Icon name={selected.icon} size={17} stroke={2.2} />}
        <span className={`select-text${selected ? "" : " muted"}`}>{selected ? selected.label : placeholder}</span>
        {selected?.note && <span className="select-note">{selected.note}</span>}
        <span className={`select-chevron${open ? " open" : ""}`}>
          <Icon name="arrow-right" size={16} stroke={2.4} />
        </span>
      </button>

      {open && (
        <div className="select-pop">
          {showSearch && (
            <div className="select-search">
              <Icon name="search" size={16} stroke={2.2} />
              <input
                type="search"
                autoFocus
                placeholder={searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          )}
          <div id={listId} className="select-list" role="listbox" aria-label={ariaLabel}>
            {visible.length === 0 ? (
              <div className="select-empty muted">Ничего не найдено</div>
            ) : (
              visible.map((option) => {
                const active = option.value === value;
                return (
                  <button
                    key={String(option.value)}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className="select-option"
                    onClick={() => choose(option.value)}
                  >
                    {option.icon && <Icon name={option.icon} size={16} stroke={2.2} />}
                    <span className="select-option-label">{option.label}</span>
                    {option.note && <span className="select-note">{option.note}</span>}
                    {active && (
                      <span className="select-check">
                        <Icon name="check" size={16} stroke={2.6} />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
