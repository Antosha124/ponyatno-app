import type { DocType, DocumentAnalysis } from "./schema";

export interface HistoryEntry {
  id: string;
  createdAt: string;
  question?: string;
  analysis: DocumentAnalysis;
}

export const DOC_TYPE_META: Record<
  DocType,
  { label: string; badgeClass: string; dotClass: string }
> = {
  utilities: {
    label: "ЖКХ",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200/80",
    dotClass: "bg-sky-500",
  },
  medical: {
    label: "Медицина",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    dotClass: "bg-emerald-500",
  },
  legal: {
    label: "Договор",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
    dotClass: "bg-indigo-500",
  },
  other: {
    label: "Документ",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200/80",
    dotClass: "bg-slate-500",
  },
};

const STORAGE_KEY = "ponyatno_history_v1";
const HISTORY_EVENT = "ponyatno-history-change";
const MAX_HISTORY_ITEMS = 40;
const EMPTY_HISTORY: HistoryEntry[] = [];

let cachedRaw: string | null = null;
let cachedEntries: HistoryEntry[] = EMPTY_HISTORY;

export function loadHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return EMPTY_HISTORY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedEntries = EMPTY_HISTORY;
      return EMPTY_HISTORY;
    }
    if (raw === cachedRaw) {
      return cachedEntries;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_HISTORY;
    const valid = parsed.filter(
      (item): item is HistoryEntry =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as HistoryEntry).id === "string" &&
        typeof (item as HistoryEntry).createdAt === "string" &&
        typeof (item as HistoryEntry).analysis === "object" &&
        (item as HistoryEntry).analysis !== null,
    );
    cachedRaw = raw;
    cachedEntries = valid;
    return cachedEntries;
  } catch {
    return EMPTY_HISTORY;
  }
}

export function getServerHistorySnapshot(): HistoryEntry[] {
  return EMPTY_HISTORY;
}

export function subscribeToHistory(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      callback();
    }
  };
  const onLocalChange = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(HISTORY_EVENT, onLocalChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(HISTORY_EVENT, onLocalChange);
  };
}

export function saveHistoryToStorage(entries: HistoryEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    const sliced = entries.slice(0, MAX_HISTORY_ITEMS);
    const raw = JSON.stringify(sliced);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedEntries = sliced;
    window.dispatchEvent(new Event(HISTORY_EVENT));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function createHistoryEntry(
  analysis: DocumentAnalysis,
  question?: string,
): HistoryEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    ...(question?.trim() ? { question: question.trim() } : {}),
    analysis,
  };
}
