"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { FolderOpen, ScanText } from "lucide-react";
import { Header } from "@/components/Header";
import { HistoryDrawer } from "@/components/HistoryDrawer";
import { LoadingState } from "@/components/LoadingState";
import { ResultView } from "@/components/ResultView";
import { Toast, type ToastMessage } from "@/components/Toast";
import { UploadZone } from "@/components/UploadZone";
import type { DemoPreset } from "@/lib/demo-data";
import {
  createHistoryEntry,
  getServerHistorySnapshot,
  loadHistory,
  saveHistoryToStorage,
  subscribeToHistory,
  type HistoryEntry,
} from "@/lib/history";
import type { CompressedImage } from "@/lib/image-compress";
import type { DocumentAnalysis } from "@/lib/schema";

type ViewMode = "upload" | "loading" | "result";

export default function HomePage() {
  const [view, setView] = useState<ViewMode>("upload");
  const [images, setImages] = useState<CompressedImage[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [activeAnalysis, setActiveAnalysis] = useState<DocumentAnalysis | null>(
    null,
  );
  const [activeQuestion, setActiveQuestion] = useState<string | undefined>(
    undefined,
  );
  const [activeIsDemo, setActiveIsDemo] = useState(false);
  const [resultKey, setResultKey] = useState(0);

  const history = useSyncExternalStore(
    subscribeToHistory,
    loadHistory,
    getServerHistorySnapshot,
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (text: string, tone: "success" | "error" = "success") => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 2400);
    },
    [],
  );

  const appendToHistory = useCallback(
    (analysis: DocumentAnalysis, askedQuestion?: string) => {
      const entry = createHistoryEntry(analysis, askedQuestion);
      const current = loadHistory();
      saveHistoryToStorage([entry, ...current]);
    },
    [],
  );

  const clearSelectedImages = useCallback(() => {
    setImages((prev) => {
      prev.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      return [];
    });
  }, []);

  const handleAnalyze = async () => {
    if (images.length === 0) return;
    setError(null);
    setView("loading");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images: images.map((img) => ({
            mimeType: img.mimeType,
            data: img.data,
          })),
          ...(question.trim() ? { question: question.trim() } : {}),
        }),
      });

      const payload: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof (payload as { error: unknown }).error === "string"
            ? (payload as { error: string }).error
            : "Не удалось расшифровать документ. Попробуйте ещё раз.";
        setError(message);
        setView("upload");
        return;
      }

      const analysis = payload as DocumentAnalysis;
      const asked = question.trim() || undefined;
      setActiveAnalysis(analysis);
      setActiveQuestion(asked);
      setActiveIsDemo(false);
      setResultKey((prev) => prev + 1);
      appendToHistory(analysis, asked);
      clearSelectedImages();
      setQuestion("");
      setView("result");
    } catch {
      setError("Ошибка сети при отправке фото. Проверьте подключение и попробуйте снова.");
      setView("upload");
    }
  };

  const handleRunDemo = (preset: DemoPreset) => {
    setError(null);
    setView("loading");

    setTimeout(() => {
      setActiveAnalysis(preset.analysis);
      setActiveQuestion(preset.question);
      setActiveIsDemo(true);
      setResultKey((prev) => prev + 1);
      appendToHistory(preset.analysis, preset.question);
      setView("result");
    }, 1000);
  };

  const handleNewDocument = () => {
    setError(null);
    setActiveAnalysis(null);
    setActiveQuestion(undefined);
    setActiveIsDemo(false);
    setView("upload");
  };

  const handleSelectHistoryEntry = (entry: HistoryEntry) => {
    setActiveAnalysis(entry.analysis);
    setActiveQuestion(entry.question);
    setActiveIsDemo(false);
    setResultKey((prev) => prev + 1);
    setHistoryOpen(false);
    setView("result");
  };

  const handleDeleteHistoryEntry = (id: string) => {
    const next = history.filter((item) => item.id !== id);
    saveHistoryToStorage(next);
    showToast("Удалено из истории");
  };

  const handleClearHistory = () => {
    saveHistoryToStorage([]);
    showToast("История очищена");
  };

  return (
    <div className="flex min-h-screen flex-col pb-20 sm:pb-8">
      <Header
        historyCount={history.length}
        onOpenHistory={() => setHistoryOpen(true)}
        onGoHome={handleNewDocument}
      />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 sm:pt-7">
        {view === "upload" && (
          <UploadZone
            images={images}
            question={question}
            error={error}
            isCompressing={isCompressing}
            onImagesChange={setImages}
            onCompressingChange={setIsCompressing}
            onQuestionChange={setQuestion}
            onError={setError}
            onAnalyze={() => void handleAnalyze()}
            onRunDemo={handleRunDemo}
          />
        )}

        {view === "loading" && <LoadingState />}

        {view === "result" && activeAnalysis && (
          <ResultView
            key={resultKey}
            analysis={activeAnalysis}
            question={activeQuestion}
            isDemo={activeIsDemo}
            onNewDocument={handleNewDocument}
            onToast={showToast}
          />
        )}
      </main>

      {/* Нижняя мобильная панель вкладок */}
      <nav
        aria-label="Навигация"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setHistoryOpen(false);
              if (view === "result") handleNewDocument();
            }}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium transition ${
              !historyOpen
                ? "text-slate-900"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <ScanText className="h-5 w-5" />
            <span>Расшифровать</span>
          </button>

          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium transition ${
              historyOpen
                ? "text-slate-900"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <span className="relative">
              <FolderOpen className="h-5 w-5" />
              {history.length > 0 && (
                <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sky-600 px-1 text-[10px] font-bold text-white">
                  {history.length}
                </span>
              )}
            </span>
            <span>Мои бумажки</span>
          </button>
        </div>
      </nav>

      <HistoryDrawer
        open={historyOpen}
        entries={history}
        onClose={() => setHistoryOpen(false)}
        onSelectEntry={handleSelectHistoryEntry}
        onDeleteEntry={handleDeleteHistoryEntry}
        onClearAll={handleClearHistory}
      />

      <Toast toast={toast} />
    </div>
  );
}
