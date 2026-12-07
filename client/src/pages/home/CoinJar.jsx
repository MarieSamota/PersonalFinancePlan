import { useId } from "react";
import { JAR, LEVELS } from "./jarData";

const FILLS = ["var(--accent-fog)", "var(--accent-sage)"];
const SIGN_TRANSFORM = "rotate(14 41 1.5) translate(40.6 0) scale(0.6429 1) translate(-40.6 0)";

export function CoinJar({ level, height = 112 }) {
  const id = useId();
  const share = Math.max(0, Math.min(1, level));
  const { coins, lean } = LEVELS[Math.round(share * (LEVELS.length - 1))];
  return (
    <svg
      className="home-jar"
      viewBox="-0.7 -18.8 78 114.1"
      width={(height * 78) / 114.1}
      height={height}
      fill="currentColor"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={id}>
          <rect x="-10" y="-60" width="100" height="69.5" />
        </clipPath>
      </defs>
      {coins.map(([x, y, angle, color, top], index) => (
        <g key={index} transform={`translate(${x} ${y}) rotate(${angle} 0 -3)`}>
          <path d={JAR.coin.sil} fill={FILLS[color]} />
          {top === 1 && <path d={JAR.coin.ell} />}
          <path d={JAR.coin.side} />
        </g>
      ))}
      {lean && (
        <g transform="rotate(16 62.4 75.6)">
          <path d={JAR.lean[0]} fill={FILLS[1]} />
          <path d={JAR.lean[1]} />
          <path d={JAR.lean[2]} />
        </g>
      )}
      <g clipPath={`url(#${id})`}>
        <ellipse cx="41" cy="1.5" rx="9" ry="14" transform="rotate(14 41 1.5)" fill={FILLS[1]} />
        {JAR.slot.map((d) => (
          <path key={d} d={d} />
        ))}
        <path
          d={JAR.sign}
          transform={SIGN_TRANSFORM}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {JAR.outline.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
