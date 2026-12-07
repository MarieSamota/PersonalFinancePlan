import { useCopy } from "../../hooks/useCopy";
import { Icon } from "../../ui/Icon";

export function CopyButton({ text, className }) {
  const { copied, copy } = useCopy();

  return (
    <button type="button" className={className} onClick={() => copy(text)} aria-live="polite">
      <Icon name={copied ? "check" : "copy"} size={16} stroke={2.2} />
      {copied ? "Скопировано" : "Скопировать"}
    </button>
  );
}
