import React, { memo, useEffect } from "react";
import { useStore } from "../store/useStore";
import type { ToastMessage } from "../types";

const DURATION = 4_000;

const ICON: Record<ToastMessage["type"], string> = {
  success: "✓",
  error: "✕",
  warning: "⚠",
  info: "ℹ",
};

const STYLE: Record<ToastMessage["type"], string> = {
  success: "bg-emerald-500/90 border-emerald-400/60",
  error: "bg-red-500/90 border-red-400/60",
  warning: "bg-amber-500/90 border-amber-400/60",
  info: "bg-sky-500/90 border-sky-400/60",
};

const ToastItem = memo(function ToastItem({ toast }: { toast: ToastMessage }) {
  const removeToast = useStore((s) => s.removeToast);

  useEffect(() => {
    const t = setTimeout(() => removeToast(toast.id), DURATION);
    return () => clearTimeout(t);
  }, [toast.id, removeToast]);

  return (
    <div
      className={`
        flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-md
        text-white text-sm font-medium shadow-xl animate-slide-up
        ${STYLE[toast.type]}
      `}
    >
      <span className="w-5 h-5 flex items-center justify-center rounded-full bg-white/20 font-bold text-xs shrink-0">
        {ICON[toast.type]}
      </span>
      <span className="flex-1">{toast.message}</span>
      <button
        onClick={() => removeToast(toast.id)}
        className="opacity-60 hover:opacity-100 transition-opacity ml-1 text-lg leading-none"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
});

export default function ToastContainer() {
  const toasts = useStore((s) => s.toasts);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none w-80"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastItem toast={toast} />
        </div>
      ))}
    </div>
  );
}
