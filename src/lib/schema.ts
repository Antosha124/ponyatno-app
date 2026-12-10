import { Type, type Schema } from "@google/genai";
import { z } from "zod";

export const DOC_TYPES = ["utilities", "medical", "legal", "other"] as const;
export type DocType = (typeof DOC_TYPES)[number];

export const MEDICAL_DISCLAIMER =
  "ИИ может ошибаться в разборе почерка. Сверьте препараты и дозировки с врачом или фармацевтом.";

const nullableString = z
  .string()
  .nullish()
  .transform((val) => {
    const trimmed = val?.trim();
    return trimmed ? trimmed : undefined;
  });

const nullableDeadline = z
  .string()
  .nullish()
  .transform((val) => {
    const trimmed = val?.trim();
    if (!trimmed) return undefined;
    return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : undefined;
  });

export interface KeyFact {
  label: string;
  value: string;
  copyable?: boolean;
}

export interface ActionItem {
  text: string;
  deadline?: string;
  priority: "high" | "normal";
}

export interface MedScheduleItem {
  medicine: string;
  dosage: string;
  timing: string;
  duration: string;
  notes?: string;
}

export interface UncertainPart {
  originalFragment: string;
  reason: string;
}

export interface DraftReply {
  title: string;
  text: string;
}

export interface DocumentAnalysis {
  docType: DocType;
  title: string;
  tldr: string;
  keyFacts: KeyFact[];
  actions: ActionItem[];
  medSchedule?: MedScheduleItem[];
  redFlags: string[];
  uncertainParts: UncertainPart[];
  draftReply?: DraftReply;
  disclaimer: string;
}

export const KeyFactSchema: z.ZodType<KeyFact> = z
  .object({
    label: z.string().trim().min(1),
    value: z.string().trim().min(1),
    copyable: z.boolean().nullish(),
  })
  .transform((item): KeyFact => ({
    label: item.label,
    value: item.value,
    ...(typeof item.copyable === "boolean" ? { copyable: item.copyable } : {}),
  }));

export const ActionItemSchema: z.ZodType<ActionItem> = z
  .object({
    text: z.string().trim().min(1),
    deadline: nullableDeadline,
    priority: z.enum(["high", "normal"]),
  })
  .transform((item): ActionItem => ({
    text: item.text,
    priority: item.priority,
    ...(item.deadline ? { deadline: item.deadline } : {}),
  }));

export const MedScheduleItemSchema: z.ZodType<MedScheduleItem> = z
  .object({
    medicine: z.string().trim().min(1),
    dosage: z.string().trim().min(1),
    timing: z.string().trim().min(1),
    duration: z.string().trim().min(1),
    notes: nullableString,
  })
  .transform((item): MedScheduleItem => ({
    medicine: item.medicine,
    dosage: item.dosage,
    timing: item.timing,
    duration: item.duration,
    ...(item.notes ? { notes: item.notes } : {}),
  }));

export const UncertainPartSchema: z.ZodType<UncertainPart> = z.object({
  originalFragment: z.string().trim().min(1),
  reason: z.string().trim().min(1),
});

export const DraftReplySchema: z.ZodType<DraftReply> = z.object({
  title: z.string().trim().min(1),
  text: z.string().trim().min(1),
});

export const DocumentAnalysisSchema: z.ZodType<DocumentAnalysis> = z
  .object({
    docType: z.enum(DOC_TYPES),
    title: z.string().trim().min(1),
    tldr: z.string().trim().min(1),
    keyFacts: z.array(KeyFactSchema),
    actions: z.array(ActionItemSchema),
    medSchedule: z.array(MedScheduleItemSchema).nullish(),
    redFlags: z.array(z.string().trim().min(1)),
    uncertainParts: z.array(UncertainPartSchema),
    draftReply: DraftReplySchema.nullish(),
    disclaimer: z.string().trim().min(1),
  })
  .transform((data): DocumentAnalysis => {
    const medSchedule =
      data.docType === "medical" && data.medSchedule && data.medSchedule.length > 0
        ? data.medSchedule
        : undefined;

    const disclaimer =
      data.docType === "medical" && !data.disclaimer.includes("фармацевтом")
        ? MEDICAL_DISCLAIMER
        : data.disclaimer;

    return {
      docType: data.docType,
      title: data.title,
      tldr: data.tldr,
      keyFacts: data.keyFacts,
      actions: data.actions,
      ...(medSchedule ? { medSchedule } : {}),
      redFlags: data.redFlags,
      uncertainParts: data.uncertainParts,
      ...(data.draftReply ? { draftReply: data.draftReply } : {}),
      disclaimer,
    };
  });

export const GeminiEnvelopeSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("ok"),
    analysis: DocumentAnalysisSchema,
  }),
  z.object({
    status: z.literal("unreadable"),
    errorMessage: z.string().trim().min(1),
  }),
]);

const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
] as const;

export const AnalyzeRequestSchema = z.object({
  images: z
    .array(
      z.object({
        mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
        data: z
          .string()
          .min(16, "Пустое изображение")
          .max(8_000_000, "Изображение слишком большое после сжатия"),
      }),
    )
    .min(1, "Загрузите хотя бы одно фото документа")
    .max(3, "Можно загрузить не более 3 фото за один раз"),
  question: z
    .string()
    .trim()
    .max(400, "Вопрос слишком длинный (максимум 400 символов)")
    .optional(),
});

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

export const GEMINI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    status: {
      type: Type.STRING,
      format: "enum",
      enum: ["ok", "unreadable"],
      description:
        "ok — документ читаем и распознан; unreadable — фото слишком размытое, тёмное или на нём нет документа.",
    },
    errorMessage: {
      type: Type.STRING,
      nullable: true,
      description:
        "Понятное объяснение ошибки на русском с советом переснять при хорошем свете (только если status === 'unreadable').",
    },
    analysis: {
      type: Type.OBJECT,
      nullable: true,
      description: "Результат разбора документа (только если status === 'ok').",
      properties: {
        docType: {
          type: Type.STRING,
          format: "enum",
          enum: ["utilities", "medical", "legal", "other"],
          description:
            "utilities — квитанция ЖКХ/счёт; medical — рецепт, выписка, анализы; legal — договор, претензия, официальное письмо; other — прочий документ.",
        },
        title: {
          type: Type.STRING,
          description:
            "Короткое понятное название документа на русском (например, «Счёт за коммуналку за ноябрь»).",
        },
        tldr: {
          type: Type.STRING,
          description:
            "1–2 предложения максимально простым живым языком — главная суть и что важно сделать.",
        },
        keyFacts: {
          type: Type.ARRAY,
          description:
            "Ключевые данные: сумма, лицевой счёт, реквизиты, ФИО, даты, номера договоров.",
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              value: { type: Type.STRING },
              copyable: { type: Type.BOOLEAN, nullable: true },
            },
            required: ["label", "value"],
          },
        },
        actions: {
          type: Type.ARRAY,
          description: "Конкретные шаги для пользователя.",
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              deadline: {
                type: Type.STRING,
                nullable: true,
                description: "Дата дедлайна строго в формате YYYY-MM-DD, если она известна.",
              },
              priority: {
                type: Type.STRING,
                format: "enum",
                enum: ["high", "normal"],
              },
            },
            required: ["text", "priority"],
          },
        },
        medSchedule: {
          type: Type.ARRAY,
          nullable: true,
          description:
            "Схема приёма лекарств. Заполняй ТОЛЬКО если docType === 'medical' и в документе есть назначения.",
          items: {
            type: Type.OBJECT,
            properties: {
              medicine: { type: Type.STRING },
              dosage: { type: Type.STRING },
              timing: { type: Type.STRING },
              duration: { type: Type.STRING },
              notes: { type: Type.STRING, nullable: true },
            },
            required: ["medicine", "dosage", "timing", "duration"],
          },
        },
        redFlags: {
          type: Type.ARRAY,
          description:
            "Скрытые риски, штрафы, странные начисления, подводные камни или важные противопоказания.",
          items: { type: Type.STRING },
        },
        uncertainParts: {
          type: Type.ARRAY,
          description:
            "Слова, названия лекарств, дозировки или цифры, которые неразборчивы, засвечены или в которых уверенность ниже 90%.",
          items: {
            type: Type.OBJECT,
            properties: {
              originalFragment: { type: Type.STRING },
              reason: { type: Type.STRING },
            },
            required: ["originalFragment", "reason"],
          },
        },
        draftReply: {
          type: Type.OBJECT,
          nullable: true,
          description:
            "Готовый шаблон вежливого, юридически грамотного ответа, заявления или уточняющего вопроса, если документ требует реакции.",
          properties: {
            title: { type: Type.STRING },
            text: { type: Type.STRING },
          },
          required: ["title", "text"],
        },
        disclaimer: {
          type: Type.STRING,
          description:
            "Короткое уместное предупреждение. Для medical обязательно: «ИИ может ошибаться в разборе почерка. Сверьте препараты и дозировки с врачом или фармацевтом.»",
        },
      },
      required: [
        "docType",
        "title",
        "tldr",
        "keyFacts",
        "actions",
        "redFlags",
        "uncertainParts",
        "disclaimer",
      ],
    },
  },
  required: ["status"],
};
