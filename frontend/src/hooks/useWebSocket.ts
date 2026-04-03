import { useEffect, useRef } from "react";
import { useStore } from "../store/useStore";
import type { SensorReading } from "../types";

const WS_URL = (import.meta as { env: Record<string, string> }).env.VITE_WS_URL ?? "ws://localhost:8000/ws";
const API_URL = (import.meta as { env: Record<string, string> }).env.VITE_API_URL ?? "http://localhost:8000";

const BASE_DELAY = 1_000;
const MAX_DELAY = 30_000;
const UI_THROTTLE_MS = 100; // 10 updates/sec max

async function fetchHistory(): Promise<void> {
  try {
    const res = await fetch(`${API_URL}/api/history`);
    if (!res.ok) return;
    const body = (await res.json()) as { readings: SensorReading[] };
    if (body.readings.length > 0) {
      useStore.getState().setHistory(body.readings);
    }
  } catch {
    // Network error during history fetch — non-fatal
  }
}

export function useWebSocket(): void {
  const wsRef = useRef<WebSocket | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attemptRef = useRef(0);
  const lastRenderRef = useRef(0);
  const mountedRef = useRef(true);

  // Stable ref to the connect function — avoids stale closures in callbacks
  const connectRef = useRef<() => void>(() => undefined);

  const connect = () => {
    if (!mountedRef.current) return;

    // Close any lingering socket
    const existing = wsRef.current;
    if (existing && existing.readyState < WebSocket.CLOSING) {
      existing.close();
    }

    useStore.getState().setWsStatus("connecting");

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) {
        ws.close();
        return;
      }
      attemptRef.current = 0;
      useStore.getState().setWsStatus("connected");
      fetchHistory();
    };

    ws.onmessage = (evt: MessageEvent<string>) => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const msg = JSON.parse(evt.data) as { type: string; data?: any };
        if (msg.type !== "sensor_data" || !msg.data) return;

        // Throttle UI updates to 10/sec
        const now = Date.now();
        if (now - lastRenderRef.current < UI_THROTTLE_MS) return;
        lastRenderRef.current = now;

        const reading = msg.data as SensorReading;
        const store = useStore.getState();
        store.setCurrentData(reading);
        store.addToHistory(reading);
      } catch {
        // Malformed message — ignore
      }
    };

    ws.onclose = () => {
      if (!mountedRef.current) return;
      useStore.getState().setWsStatus("disconnected");

      const delay = Math.min(BASE_DELAY * 2 ** attemptRef.current, MAX_DELAY);
      attemptRef.current += 1;
      timerRef.current = setTimeout(() => connectRef.current(), delay);
    };

    ws.onerror = () => {
      if (!mountedRef.current) return;
      useStore.getState().setWsStatus("error");
      useStore
        .getState()
        .addToast({ type: "error", message: "WebSocket error — check server" });
    };
  };

  // Keep the ref up to date every render
  connectRef.current = connect;

  useEffect(() => {
    mountedRef.current = true;
    connectRef.current();

    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
      wsRef.current?.close();
    };
  }, []); // intentionally empty — runs once
}
