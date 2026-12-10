"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";

export interface ToastMessage {
  id: number;
  text: string;
  tone?: "success" | "error";
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  const isError = toast.tone === "error";

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 sm:bottom-6"
    >
      <div
        className={`flex max-w-sm items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-medium shadow-lg ring-1 backdrop-blur-md transition-all ${
          isError
            ? "bg-rose-950/95 text-white ring-rose-800/60"
            : "bg-slate-900/95 text-white ring-slate-700/60"
        }`}
      >
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        )}
        <span>{toast.text}</span>
      </div>
    </div>
  );
}
