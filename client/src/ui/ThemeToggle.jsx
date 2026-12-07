import { useTheme } from "../hooks/useTheme";
import { Icon } from "./Icon";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="theme-toggle" role="group" aria-label="Тема">
      <button type="button" aria-pressed={theme === "light"} aria-label="Светлая тема" onClick={() => setTheme("light")}>
        <Icon name="sun" size={18} />
      </button>
      <button type="button" aria-pressed={theme === "dark"} aria-label="Тёмная тема" onClick={() => setTheme("dark")}>
        <Icon name="moon" size={18} />
      </button>
    </div>
  );
}
