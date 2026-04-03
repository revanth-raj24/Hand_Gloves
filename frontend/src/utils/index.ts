/**
 * Returns a CSS color string based on the bend percentage.
 * 0–33  → green
 * 34–66 → yellow
 * 67–100 → red
 */
export function getPercentColor(percent: number | null): string {
  if (percent === null) return "#6b7280";
  if (percent <= 33) return "#22c55e";
  if (percent <= 66) return "#eab308";
  return "#ef4444";
}

/**
 * Returns a trend symbol based on the last two values in a history array.
 */
export function getTrendSymbol(history: number[]): string {
  if (history.length < 2) return "→";
  const diff = history[history.length - 1] - history[history.length - 2];
  if (diff > 1) return "↑";
  if (diff < -1) return "↓";
  return "→";
}

/**
 * Clamps a value between min and max.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Formats a number to a fixed decimal string, or returns '--' if null.
 */
export function fmt(value: number | null, decimals = 1, suffix = ""): string {
  if (value === null) return "--";
  const sign = value >= 0 ? "+" : "";
  return `${sign}${value.toFixed(decimals)}${suffix}`;
}
