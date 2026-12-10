"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

const STATUS_MESSAGES = [
  "Распознавание текста и рукописных записей...",
  "Анализ формулировок и условий документа...",
  "Проверка рисков, сроков и расчётов...",
];

export function LoadingState() {
  const [statusIndex, setStatusIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
    }, 900);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl border border-sky-200/80 bg-white px-4 py-4 shadow-xs">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
          <Loader2 className="h-5 w-5 animate-spin" />
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {STATUS_MESSAGES[statusIndex]}
          </p>
          <p className="text-xs text-slate-500">
            Обычно это занимает 3–5 секунд
          </p>
        </div>
      </div>

      <div className="animate-pulse space-y-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="h-4 w-32 rounded-full bg-slate-200" />
          <div className="mt-3 h-6 w-3/4 rounded-lg bg-slate-200" />
          <div className="mt-3 space-y-2">
            <div className="h-4 w-full rounded bg-slate-100" />
            <div className="h-4 w-5/6 rounded bg-slate-100" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="h-4 w-40 rounded-full bg-slate-200" />
          <div className="mt-4 space-y-3">
            <div className="h-12 w-full rounded-xl bg-slate-100" />
            <div className="h-12 w-full rounded-xl bg-slate-100" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="h-4 w-36 rounded-full bg-slate-200" />
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="h-14 rounded-xl bg-slate-100" />
            <div className="h-14 rounded-xl bg-slate-100" />
          </div>
        </div>
      </div>
    </div>
  );
}
