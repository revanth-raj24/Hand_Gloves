import React, { memo, useMemo } from "react";
import { useStore } from "../store/useStore";
import { clamp, fmt } from "../utils";

interface Props {
  isDarkMode: boolean;
}

const PAD = 20;       // padding around the joystick circle
const RADIUS = 90;    // joystick boundary radius
const DOT_R = 9;      // moving dot radius
const SVG_SIZE = (RADIUS + PAD) * 2;
const CENTER = RADIUS + PAD;

// Normalize raw accel value (±16 g range) to -1 … +1
function normalize(val: number): number {
  return clamp(val / 4, -1, 1); // treat ±4 g as full deflection
}

// ── Axis readout ─────────────────────────────────────────────────────────────
const AxisReadout = memo(function AxisReadout({
  label,
  value,
  color,
  isDarkMode,
}: {
  label: string;
  value: number;
  color: string;
  isDarkMode: boolean;
}) {
  const labelCls = isDarkMode ? "text-gray-400" : "text-gray-500";

  return (
    <div className="flex flex-col items-center gap-1 min-w-[80px]">
      <span className={`text-[10px] font-semibold uppercase tracking-widest ${labelCls}`}>
        {label}
      </span>
      <span
        className="text-2xl font-mono font-bold leading-none"
        style={{ color }}
      >
        {fmt(value, 3)}
      </span>
      <span className={`text-[10px] ${labelCls}`}>g</span>
    </div>
  );
});

// ── Joystick canvas ──────────────────────────────────────────────────────────
const JoystickCanvas = memo(function JoystickCanvas({
  nx,
  ny,
  isDarkMode,
}: {
  nx: number; // -1 … 1
  ny: number;
  isDarkMode: boolean;
}) {
  const accent = isDarkMode ? "#22d3ee" : "#2563eb";
  const trackAlpha = isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
  const axisAlpha = isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)";

  // Map to SVG coordinates
  const dotX = CENTER + nx * RADIUS;
  const dotY = CENTER + ny * RADIUS;

  return (
    <div className="relative" style={{ width: SVG_SIZE, height: SVG_SIZE }}>
      {/* Static SVG decorations */}
      <svg
        width={SVG_SIZE}
        height={SVG_SIZE}
        className="absolute inset-0"
        aria-hidden="true"
      >
        {/* Outer boundary */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke={trackAlpha}
          strokeWidth={2}
        />
        {/* Mid-ring */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS * 0.5}
          fill="none"
          stroke={trackAlpha}
          strokeWidth={1}
          strokeDasharray="4 4"
        />
        {/* Inner dot */}
        <circle cx={CENTER} cy={CENTER} r={4} fill={trackAlpha} />
        {/* Horizontal axis */}
        <line
          x1={CENTER - RADIUS}
          y1={CENTER}
          x2={CENTER + RADIUS}
          y2={CENTER}
          stroke={axisAlpha}
          strokeWidth={1}
        />
        {/* Vertical axis */}
        <line
          x1={CENTER}
          y1={CENTER - RADIUS}
          x2={CENTER}
          y2={CENTER + RADIUS}
          stroke={axisAlpha}
          strokeWidth={1}
        />
        {/* Axis labels */}
        <text x={CENTER + RADIUS - 8} y={CENTER - 6} fill={axisAlpha} fontSize={9}>+X</text>
        <text x={CENTER - RADIUS + 2} y={CENTER - 6} fill={axisAlpha} fontSize={9}>-X</text>
        <text x={CENTER + 4} y={CENTER - RADIUS + 12} fill={axisAlpha} fontSize={9}>+Y</text>
        <text x={CENTER + 4} y={CENTER + RADIUS - 4} fill={axisAlpha} fontSize={9}>-Y</text>
      </svg>

      {/* Moving dot (CSS-animated for smoothness) */}
      <div
        className="absolute rounded-full"
        style={{
          width: DOT_R * 2,
          height: DOT_R * 2,
          left: dotX - DOT_R,
          top: dotY - DOT_R,
          background: accent,
          boxShadow: `0 0 14px ${accent}`,
          transition: "left 200ms ease, top 200ms ease",
        }}
      />
    </div>
  );
});

// ── Main component ────────────────────────────────────────────────────────────
const Accelerometer = memo(function Accelerometer({ isDarkMode }: Props) {
  const accel = useStore((s) => s.currentData?.accel ?? { x: 0, y: 0 });

  const nx = useMemo(() => normalize(accel.x), [accel.x]);
  const ny = useMemo(() => normalize(accel.y), [accel.y]);

  const accent = isDarkMode ? "#22d3ee" : "#2563eb";
  const cardCls = isDarkMode
    ? "bg-white/5 border-white/10 backdrop-blur-md"
    : "bg-white border-gray-200 shadow-sm";

  return (
    <div
      className={`rounded-2xl border p-6 ${cardCls} flex flex-col items-center gap-6`}
    >
      <div className="flex flex-col sm:flex-row items-center gap-8">
        {/* Joystick */}
        <JoystickCanvas nx={nx} ny={ny} isDarkMode={isDarkMode} />

        {/* Numeric readouts */}
        <div className="flex flex-row sm:flex-col items-center gap-6">
          <AxisReadout
            label="X Axis"
            value={accel.x}
            color={accent}
            isDarkMode={isDarkMode}
          />
          <div
            className={`h-px w-12 sm:h-12 sm:w-px ${
              isDarkMode ? "bg-white/10" : "bg-gray-200"
            }`}
          />
          <AxisReadout
            label="Y Axis"
            value={accel.y}
            color={accent}
            isDarkMode={isDarkMode}
          />
        </div>
      </div>
    </div>
  );
});

export default Accelerometer;
