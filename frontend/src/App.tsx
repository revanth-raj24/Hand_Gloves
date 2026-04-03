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

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const isDarkMode = useStore((s) => s.isDarkMode);
  const currentData = useStore((s) => s.currentData);
  const wsStatus = useStore((s) => s.wsStatus);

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
          <SectionLabel label="Flex Sensors — Live Readings" isDarkMode={isDarkMode} />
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
