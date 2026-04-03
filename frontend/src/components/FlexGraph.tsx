import React, { memo, useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  type TooltipProps,
} from "recharts";
import { useStore } from "../store/useStore";

interface Props {
  fingerName: string;
  isDarkMode: boolean;
}

// Distinct color per finger
const FINGER_COLOR: Record<string, string> = {
  Thumb: "#22d3ee",   // cyan
  Index: "#a78bfa",   // violet
  Middle: "#34d399",  // emerald
  Ring: "#fb923c",    // orange
  Pinky: "#f472b6",   // pink
};

// Custom tooltip
function CustomTooltip({
  active,
  payload,
  label,
  isDarkMode,
  color,
  fingerName,
}: TooltipProps<number, string> & {
  isDarkMode: boolean;
  color: string;
  fingerName: string;
}) {
  if (!active || !payload?.length) return null;
  const val = payload[0]?.value ?? 0;
  return (
    <div
      className={`px-3 py-2 rounded-lg border text-xs shadow-lg ${
        isDarkMode
          ? "bg-navy-800 border-white/10 text-white"
          : "bg-white border-gray-200 text-gray-800"
      }`}
    >
      <p className="font-semibold mb-0.5" style={{ color }}>
        {fingerName}
      </p>
      <p>
        Bend:{" "}
        <span className="font-mono font-bold">{(val as number).toFixed(1)}%</span>
      </p>
      <p className={`mt-0.5 ${isDarkMode ? "text-gray-500" : "text-gray-400"}`}>
        #{label}
      </p>
    </div>
  );
}

const FlexGraph = memo(function FlexGraph({ fingerName, isDarkMode }: Props) {
  const history = useStore((s) => s.history);

  const data = useMemo(
    () =>
      history.slice(-100).map((r, i) => ({
        i,
        v: r.flex.find((f) => f.name === fingerName)?.percent ?? 0,
      })),
    [history, fingerName],
  );

  const color = FINGER_COLOR[fingerName] ?? "#22d3ee";
  const gradId = `grad-${fingerName}`;

  const cardCls = isDarkMode
    ? "bg-white/5 border-white/10 backdrop-blur-md"
    : "bg-white border-gray-200 shadow-sm";

  const labelCls = isDarkMode ? "text-gray-400" : "text-gray-500";
  const tickColor = isDarkMode ? "#6b7280" : "#9ca3af";
  const gridColor = isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";

  const latest = data.length > 0 ? data[data.length - 1].v : null;

  return (
    <div className={`rounded-2xl border p-4 ${cardCls}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3
          className={`text-xs font-semibold uppercase tracking-widest ${labelCls}`}
        >
          {fingerName}
        </h3>
        {latest !== null && (
          <span
            className="text-xs font-mono font-bold"
            style={{ color }}
          >
            {latest.toFixed(1)}%
          </span>
        )}
      </div>

      {/* Chart or empty state */}
      {data.length === 0 ? (
        <div
          className={`flex items-center justify-center h-28 text-xs ${labelCls}`}
        >
          <span className="animate-pulse">Awaiting data…</span>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={110}>
          <AreaChart
            data={data}
            margin={{ top: 4, right: 2, bottom: 0, left: -24 }}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.35} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke={gridColor}
              vertical={false}
            />
            <XAxis dataKey="i" hide />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 9, fill: tickColor }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={
                <CustomTooltip
                  isDarkMode={isDarkMode}
                  color={color}
                  fingerName={fingerName}
                />
              }
            />
            <Area
              type="monotone"
              dataKey="v"
              stroke={color}
              strokeWidth={2}
              fill={`url(#${gradId})`}
              dot={false}
              activeDot={{ r: 3, fill: color }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
});

export default FlexGraph;
