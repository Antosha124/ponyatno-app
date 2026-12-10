"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  FileText,
  ImagePlus,
  Pill,
  Receipt,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { DEMO_PRESETS, type DemoPreset } from "@/lib/demo-data";
import {
  compressImageFile,
  type CompressedImage,
} from "@/lib/image-compress";

interface UploadZoneProps {
  images: CompressedImage[];
  question: string;
  error: string | null;
  isCompressing: boolean;
  onImagesChange: (images: CompressedImage[]) => void;
  onCompressingChange: (value: boolean) => void;
  onQuestionChange: (value: string) => void;
  onError: (message: string | null) => void;
  onAnalyze: () => void;
  onRunDemo: (preset: DemoPreset) => void;
}

const MAX_IMAGES = 3;

function formatKb(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
}

export function UploadZone({
  images,
  question,
  error,
  isCompressing,
  onImagesChange,
  onCompressingChange,
  onQuestionChange,
  onError,
  onAnalyze,
  onRunDemo,
}: UploadZoneProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = async (fileList: FileList | File[]) => {
    const allFiles = Array.from(fileList);
    const incoming = allFiles.filter((file) =>
      file.type.startsWith("image/"),
    );
    const rejectedNonImages = allFiles.length - incoming.length;

    if (incoming.length === 0) {
      onError("Пожалуйста, выберите изображение (JPG, PNG или фото с камеры).");
      return;
    }

    const availableSlots = MAX_IMAGES - images.length;
    if (availableSlots <= 0) {
      onError("За один раз можно загрузить не более 3 фотографий.");
      return;
    }

    const filesToProcess = incoming.slice(0, availableSlots);
    const skippedCount = incoming.length - filesToProcess.length;

    onError(null);
    onCompressingChange(true);

    try {
      const compressed = await Promise.all(
        filesToProcess.map((file) => compressImageFile(file)),
      );
      onImagesChange([...images, ...compressed]);

      if (skippedCount > 0 || rejectedNonImages > 0) {
        const parts: string[] = [];
        if (skippedCount > 0) {
          parts.push(
            `Добавлено ${compressed.length} фото (лимит — ${MAX_IMAGES} фото за раз).`,
          );
        }
        if (rejectedNonImages > 0) {
          parts.push("Файлы, не являющиеся изображениями, пропущены.");
        }
        onError(parts.join(" "));
      }
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : "Не удалось обработать фото. Попробуйте другой снимок.",
      );
    } finally {
      onCompressingChange(false);
    }
  };

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
      ) {
        return;
      }

      const items = event.clipboardData?.items;
      if (!items) return;

      const pastedFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) pastedFiles.push(file);
        }
      }

      if (pastedFiles.length > 0) {
        event.preventDefault();
        void handleFiles(pastedFiles);
      }
    };

    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images]);

  const removeImage = (id: string) => {
    const target = images.find((img) => img.id === id);
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onImagesChange(images.filter((img) => img.id !== id));
    onError(null);
  };

  const demoIcon = (id: DemoPreset["id"]) => {
    switch (id) {
      case "utilities":
        return <Receipt className="h-4 w-4 text-sky-600" />;
      case "medical":
        return <Pill className="h-4 w-4 text-emerald-600" />;
      case "legal":
        return <FileText className="h-4 w-4 text-indigo-600" />;
    }
  };

  return (
    <div className="space-y-5">
      <section className="space-y-1.5 px-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
          Анализ и расшифровка документов
        </h1>
        <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
          Загрузите фотографии платёжного документа ЖКХ, медицинского рецепта,
          результатов анализов или договора. Сервис подготовит краткое резюме,
          выявит риски и сформирует перечень действий.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              void handleFiles(e.target.files);
            }
            e.target.value = "";
          }}
        />

        <div
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsDragging(false);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files.length > 0) {
              void handleFiles(e.dataTransfer.files);
            }
          }}
          className={`flex min-h-[188px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 ${
            isDragging
              ? "border-sky-500 bg-sky-50/70"
              : "border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-slate-50"
          }`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-800 shadow-xs ring-1 ring-slate-200/70">
            {images.length > 0 ? (
              <ImagePlus className="h-6 w-6 text-sky-600" />
            ) : (
              <Camera className="h-6 w-6 text-slate-800" />
            )}
          </div>

          <p className="text-base font-semibold text-slate-900">
            {isCompressing
              ? "Сжатие изображений для передачи..."
              : images.length > 0
                ? `Добавить изображение (${images.length}/${MAX_IMAGES})`
                : "Выбрать или сфотографировать документ"}
          </p>

          <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500 sm:text-sm">
            До 3 изображений за один запрос. На компьютере файлы можно
            перетащить в область или вставить через{" "}
            <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
              Ctrl+V
            </kbd>
          </p>

          <span className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-xs ring-1 ring-slate-200/90">
            <Upload className="h-4 w-4 text-slate-500" />
            Выбрать до {MAX_IMAGES} файлов
          </span>
        </div>

        {images.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {images.map((img, index) => (
              <div
                key={img.id}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.previewUrl}
                  alt={`Страница документа ${index + 1}`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-1.5 left-1.5 rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                  {formatKb(img.compressedSizeBytes)}
                </span>
                <button
                  type="button"
                  aria-label={`Удалить фото ${index + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeImage(img.id);
                  }}
                  className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/80 text-white shadow-sm transition hover:bg-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4">
          <label
            htmlFor="user-question"
            className="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Уточняющий запрос (необязательно)
          </label>
          <input
            id="user-question"
            type="text"
            value={question}
            maxLength={400}
            onChange={(e) => onQuestionChange(e.target.value)}
            placeholder="Например: «Почему сумма в текущем месяце выше обычной?»"
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-900"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <p className="leading-relaxed">{error}</p>
          </div>
        )}

        <button
          type="button"
          disabled={images.length === 0 || isCompressing}
          onClick={onAnalyze}
          className="mt-4 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
        >
          <Sparkles className="h-4 w-4" />
          <span>Выполнить расшифровку</span>
        </button>
      </section>

      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Демонстрационные примеры
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {DEMO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onRunDemo(preset)}
              className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-left shadow-xs transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.99] sm:flex-col sm:items-start sm:gap-2"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/70">
                {demoIcon(preset.id)}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900">
                  {preset.buttonLabel}
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  {preset.subtitle}
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
