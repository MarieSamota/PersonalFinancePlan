import { useState } from "react";
import { Icon } from "../../ui/Icon";
import { tileVar } from "../../ui/colors";

export function Panel({ title, note, icon, count, tone, children }) {
  const [open, setOpen] = useState(() => window.matchMedia("(min-width: 1100px)").matches);

  return (
    <section
      className={`hist-panel ${tone ? "tile" : "card"}`}
      style={tone ? { background: tileVar(tone) } : undefined}
    >
      <button
        type="button"
        className="hist-panel-head"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="hist-panel-icon">
          <Icon name={icon} size={18} />
        </span>
        <span className="hist-panel-title">
          {title}
          {note && <span className="hist-panel-note">{note}</span>}
        </span>
        {count !== undefined && <span className="hist-panel-count">{count}</span>}
        <span className={`hist-panel-chevron${open ? " open" : ""}`}>
          <Icon name="arrow-right" size={18} />
        </span>
      </button>
      {open && <div className="hist-panel-body">{children}</div>}
    </section>
  );
}
