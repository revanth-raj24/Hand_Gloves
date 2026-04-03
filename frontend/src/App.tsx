import React, { useEffect } from "react";
import { useStore } from "./store/useStore";
import { useWebSocket } from "./hooks/useWebSocket";
import Header from "./components/Header";
import KPICard from "./components/KPICard";
import FlexGraph from "./components/FlexGraph";
import Accelerometer from "./components/Accelerometer";
import ToastContainer from "./components/Toast";

const FINGERS = ["Thumb", "Index", "Middle", "Ring", "Pinky"] as const;

// ── Skeleton loader for initial load state ────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 animate-pulse">
      <div className="flex items-center justify-between mb-3">
        <div className="h-2.5 w-12 rounded bg-white/10" />
        <div className="h-4 w-4 rounded bg-white/10" />
      </div>
      <div className="flex justify-center my-2">
        <div className="h-24 w-24 rounded-full bg-white/10" />
      </div>
      <div className="flex justify-between mt-2">
        <div className="h-2 w-16 rounded bg-white/10" />
        <div className="h-4 w-4 rounded bg-white/10" />
      </div>
    </div>
  );
}

// ── Section label ─────────────────────────────────────────────────────────────
function SectionLabel({
  label,
  isDarkMode,
}: {
  label: string;
  isDarkMode: boolean;
}) {
  return (
    <h2
      className={`text-[11px] font-bold uppercase tracking-[0.2em] mb-4 ${
        isDarkMode ? "text-cyan-500" : "text-blue-600"
      }`}
    >
      {label}
    </h2>
  );
}

// ── CSV download helper ───────────────────────────────────────────────────────
function downloadCSV(history: import("./types").SensorReading[]) {
  if (history.length === 0) return;

  const FINGERS = ["Thumb", "Index", "Middle", "Ring", "Pinky"] as const;
  const headers = [
    "timestamp",
    ...FINGERS.flatMap((f) => [`${f}_raw`, `${f}_percent`]),
    "accel_x",
    "accel_y",
  ];

  const rows = history.map((r) => {
    const flexCols = FINGERS.flatMap((f) => {
      const s = r.flex.find((x) => x.name === f);
      return [s?.raw ?? "", s?.percent ?? ""];
    });
    return [r.server_timestamp, ...flexCols, r.accel.x, r.accel.y];
  });

  const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `glove_data_${new Date().toISOString().replace(/[:.]/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const isDarkMode = useStore((s) => s.isDarkMode);
  const currentData = useStore((s) => s.currentData);
  const wsStatus = useStore((s) => s.wsStatus);
  const history = useStore((s) => s.history);

  // Connect to WebSocket
  useWebSocket();

  // Sync dark mode class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [isDarkMode]);

  const isLoading = wsStatus === "connecting" && currentData === null;

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDarkMode ? "bg-navy-900 text-white" : "bg-gray-50 text-gray-900"
      }`}
    >
      <Header />

      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">

        {/* ── KPI Cards ─────────────────────────────────────────────────────── */}
        <section className="animate-fade-in">
          <div className="flex items-center justify-between mb-4">
            <h2
              className={`text-[11px] font-bold uppercase tracking-[0.2em] ${
                isDarkMode ? "text-cyan-500" : "text-blue-600"
              }`}
            >
              Flex Sensors — Live Readings
            </h2>
            <button
              onClick={() => downloadCSV(history)}
              disabled={history.length === 0}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                history.length === 0
                  ? "opacity-40 cursor-not-allowed"
                  : isDarkMode
                  ? "bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 border border-cyan-500/30"
                  : "bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200"
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
              Download CSV {history.length > 0 && `(${history.length})`}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {isLoading
              ? FINGERS.map((f) => <SkeletonCard key={f} />)
              : FINGERS.map((finger) => {
                  const sensor = currentData?.flex.find(
                    (s) => s.name === finger,
                  );
                  return (
                    <KPICard
                      key={finger}
                      name={finger}
                      percent={sensor?.percent ?? null}
                      raw={sensor?.raw ?? null}
                      isDarkMode={isDarkMode}
                    />
                  );
                })}
          </div>
        </section>

        {/* ── Flex History Graphs ───────────────────────────────────────────── */}
        <section className="animate-fade-in">
          <SectionLabel
            label="Flex Sensor History — Last 100 Readings"
            isDarkMode={isDarkMode}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {FINGERS.map((finger) => (
              <FlexGraph
                key={finger}
                fingerName={finger}
                isDarkMode={isDarkMode}
              />
            ))}
          </div>
        </section>

        {/* ── Accelerometer ─────────────────────────────────────────────────── */}
        <section className="animate-fade-in">
          <SectionLabel label="Accelerometer — XY Plane" isDarkMode={isDarkMode} />
          <div
            className={`rounded-2xl border p-6 ${
              isDarkMode
                ? "bg-white/5 border-white/10 backdrop-blur-md"
                : "bg-white border-gray-200 shadow-sm"
            }`}
          >
            <div className="flex justify-center">
              <Accelerometer isDarkMode={isDarkMode} />
            </div>
          </div>
        </section>
      </main>

      {/* ── Toast notifications ───────────────────────────────────────────── */}
      <ToastContainer />
    </div>
  );
}
