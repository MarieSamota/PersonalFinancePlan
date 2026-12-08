import { useState } from "react";
import { Icon } from "./Icon";

export function Accordion({ title, meta, defaultOpen = false, className = "", style, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className={`card acc ${className}`.trim()} style={style}>
      <button type="button" className="acc-head" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="acc-title">{title}</span>
        {meta && <span className="acc-meta muted">{meta}</span>}
        <span className={`acc-chevron${open ? " open" : ""}`}>
          <Icon name="arrow-right" size={18} stroke={2.4} />
        </span>
      </button>
      {open && <div className="acc-body">{children}</div>}
    </section>
  );
}
