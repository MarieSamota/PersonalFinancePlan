import { useTheme } from "../hooks/useTheme";

export function Wordmark({ height = 42 }) {
  const { theme } = useTheme();
  return (
    <img
      src={`/brand/kupiika-v22-${theme}.svg`}
      alt="Kupiika"
      height={height}
      style={{ height, width: "auto", display: "block" }}
    />
  );
}

export function JarMark({ height = 32 }) {
  const { theme } = useTheme();
  return (
    <img
      src={`/brand/kupiika-jar-1-${theme}.svg`}
      alt=""
      height={height}
      style={{ height, width: "auto", display: "block" }}
    />
  );
}

export function Logo() {
  return (
    <span className="brand">
      <JarMark height={32} />
      <Wordmark height={42} />
    </span>
  );
}
