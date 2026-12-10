"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Trash2, X } from "lucide-react";
import { DOC_TYPE_META, type HistoryEntry } from "@/lib/history";
import type { DocType } from "@/lib/schema";

interface HistoryDrawerProps {
  open: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onSelectEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

type FilterType = "all" | DocType;

const FILTER_OPTIONS: Array<{ id: FilterType; label: string }> = [
  { id: "all", label: "Все" },
  { id: "utilities", label: "ЖКХ" },
  { id: "medical", label: "Медицина" },
  { id: "legal", label: "Договоры" },
  { id: "other", label: "Другое" },
];

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function HistoryDrawer({
  open,
  entries,
  onClose,
  onSelectEntry,
  onDeleteEntry,
  onClearAll,
}: HistoryDrawerProps) {
  const [filter, setFilter] = useState<FilterType>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const filteredEntries = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter !== "all" && entry.analysis.docType !== filter) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = [
        entry.analysis.title,
        entry.analysis.tldr,
        entry.question ?? "",
        ...entry.analysis.keyFacts.map((f) => `${f.label} ${f.value}`),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [entries, filter, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/40 backdrop-blur-xs sm:items-stretch sm:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Архив документов"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <aside className="relative z-10 flex max-h-[88vh] w-full flex-col rounded-t-3xl bg-[#F5F7FA] shadow-2xl sm:h-full sm:max-h-none sm:max-w-md sm:rounded-l-3xl sm:rounded-tr-none">
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-5 py-4 rounded-t-3xl sm:rounded-tl-3xl sm:rounded-tr-none">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Архив документов</h2>
            <p className="text-xs text-slate-500">
              Сведения хранятся только в браузере, без изображений
            </p>
          </div>
          <button
            type="button"
            aria-label="Закрыть историю"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 border-b border-slate-200/70 bg-white px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по названию, сумме, лекарству..."
              className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FILTER_OPTIONS.map((option) => {
              const active = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFilter(option.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {filteredEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                {entries.length === 0
                  ? "Архив расшифровок пуст"
                  : "Совпадений не найдено"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Выполните анализ документа или запустите демонстрационный пример —
                результат отобразится здесь.
              </p>
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const meta = DOC_TYPE_META[entry.analysis.docType];
              return (
                <div
                  key={entry.id}
                  className="group flex items-start gap-2 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition hover:border-slate-300"
                >
                  <button
                    type="button"
                    onClick={() => onSelectEntry(entry)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(entry.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-semibold text-slate-900">
                      {entry.analysis.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {entry.analysis.tldr}
                    </p>
                  </button>

                  <button
                    type="button"
                    aria-label={`Удалить «${entry.analysis.title}»`}
                    onClick={() => onDeleteEntry(entry.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {entries.length > 0 && (
          <div className="border-t border-slate-200/80 bg-white px-5 py-3">
            <button
              type="button"
              onClick={onClearAll}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-100/80"
            >
              <Trash2 className="h-4 w-4" />
              <span>Очистить историю</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
