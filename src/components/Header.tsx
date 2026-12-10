"use client";

import { FolderOpen, ShieldCheck, Sparkles } from "lucide-react";

interface HeaderProps {
  historyCount: number;
  onOpenHistory: () => void;
  onGoHome: () => void;
}

export function Header({ historyCount, onOpenHistory, onGoHome }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-[#F5F7FA]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={onGoHome}
          className="flex min-h-[40px] items-center gap-2.5 text-left transition-opacity hover:opacity-85"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex flex-col">
            <span className="text-base font-semibold leading-tight tracking-tight text-slate-900">
              Дешифратор
            </span>
            <span className="truncate text-[11px] font-medium text-slate-500">
              AZ901 · Анализ документов
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          <div className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span className="hidden sm:inline">
              Файлы не сохраняются на сервере
            </span>
            <span className="sm:hidden">Без хранения фото</span>
          </div>

          <button
            type="button"
            onClick={onOpenHistory}
            className="hidden min-h-[40px] items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 sm:inline-flex"
          >
            <FolderOpen className="h-4 w-4 text-slate-500" />
            <span>Архив</span>
            {historyCount > 0 && (
              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
                {historyCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
