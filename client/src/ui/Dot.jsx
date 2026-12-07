import { accentVar } from "./colors";

export function Dot({ color }) {
  return <span className="dot" style={{ background: accentVar(color) }} />;
}
