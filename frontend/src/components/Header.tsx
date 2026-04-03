import React, { memo, useEffect, useState } from "react";
import { useStore } from "../store/useStore";
import type { WSStatus } from "../types";

// ── Status indicator ─────────────────────────────────────────────────────────
const STATUS_COLOR: Record<WSStatus, string> = {
  connected: "bg-emerald-400",
  connecting: "bg-amber-400",
  disconnected: "bg-red-500",
  error: "bg-red-500",
};

const STATUS_LABEL: Record<WSStatus, string> = {
  connected: "Live",
  connecting: "Connecting…",
  disconnected: "Offline",
  error: "Error",
};

const StatusBadge = memo(function StatusBadge({ status }: { status: WSStatus }) {
  const isPulsing = status === "connecting" || status === "connected";
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5">
      <span
        className={`w-2 h-2 rounded-full ${STATUS_COLOR[status]} ${isPulsing ? "animate-pulse-dot" : ""}`}
      />
      <span className="text-xs font-semibold tracking-wide">{STATUS_LABEL[status]}</span>
    </div>
  );
});

// ── Clock ────────────────────────────────────────────────────────────────────
function LiveClock() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="hidden sm:flex flex-col items-end leading-tight">
      <span className="text-[11px] opacity-60">
        {now.toLocaleDateString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
      </span>
      <span className="text-sm font-mono font-semibold">
        {now.toLocaleTimeString()}
      </span>
    </div>
  );
}

// ── Theme toggle ─────────────────────────────────────────────────────────────
const ThemeToggle = memo(function ThemeToggle({
  isDark,
  toggle,
}: {
  isDark: boolean;
  toggle: () => void;
}) {
  return (
    <button
      onClick={toggle}
      className="p-2 rounded-lg transition-colors hover:bg-white/10 active:scale-95"
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-label="Toggle theme"
    >
      <span className="text-lg leading-none">{isDark ? "☀️" : "🌙"}</span>
    </button>
  );
});

// ── Header ───────────────────────────────────────────────────────────────────
export default function Header() {
  const wsStatus = useStore((s) => s.wsStatus);
  const isDarkMode = useStore((s) => s.isDarkMode);
  const toggleTheme = useStore((s) => s.toggleTheme);

  return (
    <header
      className={`sticky top-0 z-50 border-b backdrop-blur-md transition-colors duration-300 ${
        isDarkMode
          ? "bg-navy-900/90 border-white/8 text-white"
          : "bg-white/90 border-gray-200 text-gray-900"
      }`}
    >
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-base ${
                isDarkMode ? "bg-cyan-500/20" : "bg-blue-100"
              }`}
            >
              🤚
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-tight leading-tight truncate">
                Hand Glove{" "}
                <span
                  className={
                    isDarkMode ? "text-cyan-400" : "text-blue-600"
                  }
                >
                  Rehabilitation
                </span>{" "}
                &amp; Therapy Monitor
              </h1>
              <p
                className={`text-[11px] hidden sm:block truncate ${
                  isDarkMode ? "text-gray-500" : "text-gray-400"
                }`}
              >
                ESP32 Smart Glove · Real-time Dashboard
              </p>
            </div>
          </div>

          {/* Controls */}
          <div
            className={`flex items-center gap-3 shrink-0 ${
              isDarkMode ? "text-gray-200" : "text-gray-700"
            }`}
          >
            <LiveClock />
            <div className="h-6 w-px bg-current opacity-10" />
            <StatusBadge status={wsStatus} />
            <ThemeToggle isDark={isDarkMode} toggle={toggleTheme} />
          </div>
        </div>
      </div>
    </header>
  );
}
