import { create } from "zustand";
import type { SensorReading, WSStatus, ToastMessage, ToastType } from "../types";

const HISTORY_LIMIT = 100;

interface AppState {
  // Sensor data
  currentData: SensorReading | null;
  history: SensorReading[];

  // WebSocket
  wsStatus: WSStatus;

  // UI
  isDarkMode: boolean;
  toasts: ToastMessage[];

  // Actions
  setCurrentData: (data: SensorReading) => void;
  setHistory: (readings: SensorReading[]) => void;
  addToHistory: (data: SensorReading) => void;
  setWsStatus: (status: WSStatus) => void;
  toggleTheme: () => void;
  addToast: (toast: { type: ToastType; message: string }) => void;
  removeToast: (id: string) => void;
}

export const useStore = create<AppState>()((set) => ({
  currentData: null,
  history: [],
  wsStatus: "disconnected",
  isDarkMode: true,
  toasts: [],

  setCurrentData: (data) => set({ currentData: data }),

  setHistory: (readings) =>
    set({
      history: readings.slice(-HISTORY_LIMIT),
      currentData: readings.length > 0 ? readings[readings.length - 1] : null,
    }),

  addToHistory: (data) =>
    set((state) => ({
      history:
        state.history.length >= HISTORY_LIMIT
          ? [...state.history.slice(1), data]
          : [...state.history, data],
    })),

  setWsStatus: (wsStatus) => set({ wsStatus }),

  toggleTheme: () => set((state) => ({ isDarkMode: !state.isDarkMode })),

  addToast: ({ type, message }) =>
    set((state) => ({
      toasts: [
        ...state.toasts.slice(-4), // max 5 toasts
        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, type, message },
      ],
    })),

  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
