import React, { memo, useMemo } from "react";
import { useStore } from "../store/useStore";
import { getPercentColor, getTrendSymbol } from "../utils";

// ── Circular SVG progress ring ───────────────────────────────────────────────
const RADIUS = 38;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const CircularRing = memo(function CircularRing({
  percent,
  color,
}: {
  percent: number;
  color: string;
}) {
  const offset = CIRCUMFERENCE - (Math.max(0, Math.min(100, percent)) / 100) * CIRCUMFERENCE;

  return (
    <svg
      width={96}
      height={96}
      viewBox="0 0 96 96"
      className="-rotate-90"
      aria-hidden="true"
    >
      {/* Track */}
      <circle
        cx={48}
        cy={48}
        r={RADIUS}
        fill="none"
        stroke="currentColor"
        strokeWidth={7}
        className="opacity-10"
      />
      {/* Progress */}
      <circle
        cx={48}
        cy={48}
        r={RADIUS}
        fill="none"
        stroke={color}
        strokeWidth={7}
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 300ms ease, stroke 300ms ease" }}
      />
    </svg>
  );
});

// ── Card ─────────────────────────────────────────────────────────────────────
interface KPICardProps {
  name: string;
  percent: number | null;
  raw: number | null;
  isDarkMode: boolean;
}

const FINGER_EMOJI: Record<string, string> = {
  Thumb: "👍",
  Index: "☝️",
  Middle: "🖕",
  Ring: "💍",
  Pinky: "🤙",
};

const KPICard = memo(function KPICard({
  name,
  percent,
  raw,
  isDarkMode,
}: KPICardProps) {
  const history = useStore(
    (s) =>
      s.history
        .slice(-20)
        .map((r) => r.flex.find((f) => f.name === name)?.percent ?? 0),
  );

  const color = useMemo(() => getPercentColor(percent), [percent]);
  const trend = useMemo(() => getTrendSymbol(history), [history]);

  const displayPct = percent !== null ? `${percent.toFixed(1)}%` : "--";
  const displayRaw = raw !== null ? raw.toString() : "--";

  const trendColor =
    trend === "↑" ? "#ef4444" : trend === "↓" ? "#22c55e" : "#6b7280";

  return (
    <div
      className={`
        relative rounded-2xl p-4 border transition-all duration-200
        hover:scale-[1.03] hover:shadow-xl cursor-default select-none
        ${
          isDarkMode
            ? "bg-white/5 border-white/10 backdrop-blur-md hover:shadow-cyan-500/10"
            : "bg-white border-gray-200 shadow-sm hover:shadow-blue-100"
        }
      `}
    >
      {/* Finger name */}
      <div className="flex items-center justify-between mb-2">
        <span
          className={`text-xs font-semibold uppercase tracking-widest ${
            isDarkMode ? "text-gray-400" : "text-gray-500"
          }`}
        >
          {name}
        </span>
        <span className="text-base" role="img" aria-label={name}>
          {FINGER_EMOJI[name] ?? "✋"}
        </span>
      </div>

      {/* Circular progress + center label */}
      <div className="flex flex-col items-center my-1">
        <div className="relative">
          <CircularRing percent={percent ?? 0} color={color} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className="text-base font-bold leading-none"
              style={{ color }}
            >
              {displayPct}
            </span>
          </div>
        </div>
      </div>

      {/* Raw + trend */}
      <div className="flex items-center justify-between mt-2">
        <span
          className={`text-[11px] font-mono ${
            isDarkMode ? "text-gray-500" : "text-gray-400"
          }`}
        >
          raw&nbsp;{displayRaw}
        </span>
        <span
          className="text-lg font-bold leading-none"
          style={{ color: trendColor }}
          aria-label={`trend ${trend}`}
        >
          {trend}
        </span>
      </div>

      {/* Color-coded bottom accent bar */}
      <div
        className="absolute bottom-0 left-4 right-4 h-0.5 rounded-full"
        style={{
          background: color,
          opacity: 0.6,
          transition: "background 300ms ease",
        }}
      />
    </div>
  );
});

export default KPICard;
