"use client";

import { useState } from "react";
import {
  AlertOctagon,
  CalendarPlus,
  Check,
  ChevronDown,
  Copy,
  Eye,
  Info,
  Pill,
  PlusCircle,
  Share2,
} from "lucide-react";
import { DOC_TYPE_META } from "@/lib/history";
import { downloadIcsEvent } from "@/lib/ics";
import type { DocumentAnalysis } from "@/lib/schema";
import { formatAnalysisForShare } from "@/lib/share";

interface ResultViewProps {
  analysis: DocumentAnalysis;
  question?: string;
  isDemo?: boolean;
  onNewDocument: () => void;
  onToast: (text: string, tone?: "success" | "error") => void;
}

function formatDateRu(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function ResultView({
  analysis,
  question,
  isDemo,
  onNewDocument,
  onToast,
}: ResultViewProps) {
  const [checkedActions, setCheckedActions] = useState<Record<number, boolean>>(
    {},
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [replyOpen, setReplyOpen] = useState(false);

  const typeMeta = DOC_TYPE_META[analysis.docType];

  const handleCopy = async (text: string, key: string, toastText = "Скопировано") => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (!copied) {
          throw new Error("Copy failed");
        }
      }
      setCopiedKey(key);
      onToast(toastText);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      onToast("Не удалось скопировать в буфер обмена", "error");
    }
  };

  const handleDownloadIcs = (text: string, deadline: string) => {
    try {
      downloadIcsEvent({
        summary: `${analysis.title}: ${text.slice(0, 72)}`,
        description: `${text}\n\n${analysis.tldr}`,
        deadline,
      });
      onToast("Событие для календаря (.ics) скачано");
    } catch {
      onToast("Не удалось создать файл календаря", "error");
    }
  };

  const handleShare = async () => {
    const summaryText = formatAnalysisForShare(analysis);
    await handleCopy(
      summaryText,
      "share-summary",
      "Сводка скопирована — можно отправить в мессенджер",
    );
  };

  const toggleAction = (index: number) => {
    setCheckedActions((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${typeMeta.badgeClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${typeMeta.dotClass}`} />
            {typeMeta.label}
          </span>
          {isDemo && (
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
              Демо-режим
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onNewDocument}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
        >
          <PlusCircle className="h-4 w-4 text-slate-600" />
          <span>Новый документ</span>
        </button>
      </div>

      {/* Краткое резюме */}
      <section className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-white via-white to-sky-50/60 p-5 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
          Краткое резюме
        </p>
        <h1 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900">
          {analysis.title}
        </h1>
        {question && (
          <p className="mt-2 rounded-xl bg-slate-100/80 px-3 py-2 text-xs text-slate-600">
            Ваш запрос: <span className="font-medium text-slate-800">«{question}»</span>
          </p>
        )}
        <p className="mt-3 text-base leading-relaxed text-slate-800">
          {analysis.tldr}
        </p>
      </section>

      {/* Требует ручной проверки */}
      {analysis.uncertainParts.length > 0 && (
        <section className="rounded-2xl border border-amber-300/90 bg-amber-50/90 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-amber-900">
            <Eye className="h-5 w-5 shrink-0 text-amber-600" />
            <h2 className="text-base font-semibold">Требует ручной проверки</h2>
          </div>
          <p className="mt-1 text-xs text-amber-800/90">
            Данные фрагменты распознаны с недостаточной достоверностью — рекомендуем сверить их с оригиналом документа.
          </p>
          <ul className="mt-3 space-y-2.5">
            {analysis.uncertainParts.map((part, idx) => (
              <li
                key={`${part.originalFragment}-${idx}`}
                className="rounded-xl border border-amber-200/90 bg-white/80 px-3.5 py-2.5 text-sm"
              >
                <p className="font-mono text-xs font-semibold text-amber-950">
                  {part.originalFragment}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                  {part.reason}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Выявленные риски */}
      {analysis.redFlags.length > 0 && (
        <section className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-rose-900">
            <AlertOctagon className="h-5 w-5 shrink-0 text-rose-600" />
            <h2 className="text-base font-semibold">
              Выявленные риски и замечания
            </h2>
          </div>
          <ul className="mt-3 space-y-2">
            {analysis.redFlags.map((flag, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl border border-rose-200/70 bg-white/80 px-3.5 py-2.5 text-sm leading-relaxed text-rose-950"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Рекомендуемые действия */}
      {analysis.actions.length > 0 && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Рекомендуемые действия
          </h2>
          <div className="mt-3 space-y-2.5">
            {analysis.actions.map((action, idx) => {
              const checked = Boolean(checkedActions[idx]);
              return (
                <div
                  key={idx}
                  className={`rounded-xl border p-3.5 transition ${
                    checked
                      ? "border-slate-200/70 bg-slate-50/70"
                      : action.priority === "high"
                        ? "border-rose-200/80 bg-rose-50/25"
                        : "border-slate-200/80 bg-white"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      aria-label={`Отметить шаг: ${action.text}`}
                      onClick={() => toggleAction(idx)}
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                        checked
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-300 bg-white text-transparent hover:border-slate-400"
                      }`}
                    >
                      <Check className="h-4 w-4" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {action.priority === "high" && !checked && (
                          <span className="inline-flex items-center rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                            Важно
                          </span>
                        )}
                        {action.deadline && (
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                            До {formatDateRu(action.deadline)}
                          </span>
                        )}
                      </div>

                      <p
                        onClick={() => toggleAction(idx)}
                        className={`mt-1.5 cursor-pointer text-sm leading-relaxed ${
                          checked
                            ? "text-slate-400 line-through"
                            : "text-slate-800"
                        }`}
                      >
                        {action.text}
                      </p>

                      {action.deadline && (
                        <button
                          type="button"
                          onClick={() =>
                            handleDownloadIcs(action.text, action.deadline!)
                          }
                          className="mt-2.5 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                        >
                          <CalendarPlus className="h-3.5 w-3.5 text-sky-600" />
                          <span>В календарь (.ics)</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Таблица приёма препаратов */}
      {analysis.docType === "medical" &&
        analysis.medSchedule &&
        analysis.medSchedule.length > 0 && (
          <section className="rounded-2xl border border-emerald-200/80 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex items-center gap-2 text-slate-900">
              <Pill className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-semibold">
                Схема приёма препаратов
              </h2>
            </div>

            <div className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80">
              <div className="hidden bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-500 sm:grid sm:grid-cols-12 sm:gap-3">
                <div className="sm:col-span-4">Препарат и доза</div>
                <div className="sm:col-span-5">Как принимать</div>
                <div className="sm:col-span-3">Курс</div>
              </div>

              {analysis.medSchedule.map((item, idx) => (
                <div
                  key={`${item.medicine}-${idx}`}
                  className="grid grid-cols-1 gap-1.5 bg-white px-4 py-3 sm:grid-cols-12 sm:items-start sm:gap-3"
                >
                  <div className="sm:col-span-4">
                    <p className="text-sm font-semibold text-slate-900">
                      {item.medicine}
                    </p>
                    <p className="text-xs font-medium text-emerald-700">
                      {item.dosage}
                    </p>
                  </div>
                  <div className="sm:col-span-5">
                    <p className="text-sm text-slate-700">{item.timing}</p>
                    {item.notes && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.notes}
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-3">
                    <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {item.duration}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

      {/* Реквизиты и данные */}
      {analysis.keyFacts.length > 0 && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Ключевые данные и реквизиты
          </h2>
          <dl className="mt-3 divide-y divide-slate-100">
            {analysis.keyFacts.map((fact, idx) => {
              const keyId = `fact-${idx}`;
              const isCopied = copiedKey === keyId;
              return (
                <div
                  key={`${fact.label}-${idx}`}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <dt className="text-xs text-slate-500">{fact.label}</dt>
                    <dd className="mt-0.5 break-words text-sm font-semibold text-slate-900">
                      {fact.value}
                    </dd>
                  </div>
                  {(fact.copyable ?? false) && (
                    <button
                      type="button"
                      onClick={() => handleCopy(fact.value, keyId)}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Скопировано</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-slate-500" />
                          <span>Копировать</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </dl>
        </section>
      )}

      {/* Аккордеон: Готовый ответ / заявление */}
      {analysis.draftReply && (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <button
            type="button"
            aria-expanded={replyOpen}
            onClick={() => setReplyOpen((prev) => !prev)}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50/70 sm:px-5"
          >
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Проект ответа / заявления
              </span>
              <span className="mt-0.5 block text-sm font-semibold text-slate-900">
                {analysis.draftReply.title}
              </span>
            </div>
            <ChevronDown
              className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                replyOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {replyOpen && (
            <div className="border-t border-slate-100 px-4 pb-4 pt-3 sm:px-5 sm:pb-5">
              <pre className="whitespace-pre-wrap rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 font-sans text-sm leading-relaxed text-slate-800">
                {analysis.draftReply.text}
              </pre>
              <button
                type="button"
                onClick={() =>
                  handleCopy(analysis.draftReply!.text, "draft-reply")
                }
                className="mt-3 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                {copiedKey === "draft-reply" ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span>Текст скопирован</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Скопировать текст</span>
                  </>
                )}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Кнопка Поделиться сводкой */}
      <button
        type="button"
        onClick={handleShare}
        className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.99]"
      >
        <Share2 className="h-4 w-4 text-sky-600" />
        <span>Поделиться сводкой</span>
      </button>

      {/* Дисклеймер */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/70 bg-slate-100/70 px-4 py-3 text-xs leading-relaxed text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        <p>{analysis.disclaimer}</p>
      </div>
    </div>
  );
}
