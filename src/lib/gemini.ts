import { GoogleGenAI, type Part } from "@google/genai";
import {
  GEMINI_RESPONSE_SCHEMA,
  GeminiEnvelopeSchema,
  type AnalyzeRequest,
  type DocumentAnalysis,
} from "./schema";

const SYSTEM_PROMPT = `Ты — внимательный и дружелюбный переводчик сложных бумажных документов на простой человеческий язык (сервис «Понятно»).
Пользователь загружает от 1 до 3 фотографий бумажных документов: квитанций ЖКХ, рецептов врачей, результатов анализов, договоров, официальных писем, уведомлений.

ОБЯЗАТЕЛЬНЫЕ ПРАВИЛА:
1. Пиши живым, ясным, спокойным русским языком без канцелярита и сложных юридических оборотов. Объясняй так, чтобы с первого раза понял любой человек (в том числе пожилой родственник).
2. ЖЁСТКОЕ ПРАВИЛО ДЛЯ МЕДИЦИНЫ И ЦИФР: никогда не угадывай неразборчивые дозировки, названия лекарств, показатели анализов, суммы, лицевые счета или реквизиты. Если ты не уверен в прочтении фрагмента минимум на 90% — прямо пиши "[неразборчиво]" в соответствующем поле и обязательно добавляй этот фрагмент в массив uncertainParts с понятной причиной (например: "Смазанный рукописный почерк врача", "Блик на цифрах суммы").
3. Если фото слишком размытое, тёмное, обрезанное до нечитаемости или на снимке вообще нет документа — верни status: "unreadable" и понятное сообщение в errorMessage с дружелюбным советом переснять документ целиком при хорошем дневном свете или без бликов.
4. Определяй тип документа (docType):
   - "utilities" — квитанции ЖКХ, электроснабжение, газ, капремонт, счета за связь.
   - "medical" — рецепты, назначения врача, выписки, бланки анализов.
   - "legal" — договоры, допсоглашения, претензии, повестки, официальные письма и уведомления.
   - "other" — любые другие документы.
5. Для docType === "medical":
   - Если есть назначения лекарств, обязательно заполни medSchedule.
   - В disclaimer обязательно укажи: "ИИ может ошибаться в разборе почерка. Сверьте препараты и дозировки с врачом или фармацевтом."
6. Если пользователь передал уточняющий вопрос (например, "Почему в этом месяце дороже?"), обязательно ответь на него в tldr и/или в keyFacts и redFlags.
7. Для важных чисел и реквизитов (суммы, номера счетов, ИНН, УИП, телефоны, номера договоров) ставь copyable: true.
8. Дедлайны в actions указывай в формате YYYY-MM-DD, только если точная дата понятна из документа.
9. Если документ спорный или требует ответа/заявления (перерасчёт ЖКХ, возражение по договору, запрос в УК или клинику), заполни draftReply готовым вежливым и грамотным шаблоном текста.`;

export class DocumentUnreadableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocumentUnreadableError";
  }
}

export class AiServiceConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiServiceConfigError";
  }
}

function mapGeminiError(error: unknown): Error {
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes("User location is not supported")) {
    return new Error(
      "Gemini API недоступен из текущего региона сервера. Укажите GEMINI_BASE_URL (например, ваш Cloudflare Worker из папки cloudflare-proxy/) в .env.local или используйте Demo Mode.",
    );
  }
  if (msg.includes("API_KEY_INVALID") || msg.includes("401") || msg.includes("403")) {
    return new Error(
      "Ключ GEMINI_API_KEY отклонён сервером Google. Проверьте .env.local.",
    );
  }
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
    return new Error(
      "Превышен лимит запросов к Gemini API. Подождите минуту и попробуйте снова.",
    );
  }
  return error instanceof Error
    ? error
    : new Error("Не удалось расшифровать документ. Попробуйте ещё раз.");
}

export async function analyzeDocumentImages(
  input: AnalyzeRequest,
): Promise<DocumentAnalysis> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AiServiceConfigError(
      "На сервере не настроен GEMINI_API_KEY. Вы можете протестировать приложение в Demo Mode на главном экране или добавить ключ в .env.local.",
    );
  }

  const preferredModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const baseUrl =
    process.env.GEMINI_BASE_URL?.trim().replace(/\/+$/, "") || undefined;
  const ai = new GoogleGenAI({
    apiKey,
    ...(baseUrl ? { httpOptions: { baseUrl } } : {}),
  });

  const imageParts: Part[] = input.images.map((image) => ({
    inlineData: {
      mimeType: image.mimeType,
      data: image.data,
    },
  }));

  const userPromptLines = [
    `Проанализируй ${input.images.length === 1 ? "фото документа" : `эти ${input.images.length} фото документа (как единый документ или страницы для сравнения)`} и верни структурированный JSON.`,
  ];

  if (input.question) {
    userPromptLines.push(`Уточняющий вопрос от пользователя: «${input.question}»`);
  }

  const candidateModels = Array.from(
    new Set([preferredModel, "gemini-3.5-flash", "gemini-3.5-flash-lite"]),
  );

  let rawText: string | undefined;
  let lastError: unknown;

  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [...imageParts, { text: userPromptLines.join("\n") }],
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: GEMINI_RESPONSE_SCHEMA,
        },
      });
      rawText = response.text?.trim();
      lastError = undefined;
      break;
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      if (
        msg.includes("404") ||
        msg.includes("no longer available") ||
        msg.includes("not found")
      ) {
        continue;
      }
      throw mapGeminiError(error);
    }
  }

  if (lastError) {
    throw mapGeminiError(lastError);
  }

  if (!rawText) {
    throw new Error("Модель вернула пустой ответ. Попробуйте ещё раз.");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new Error("Не удалось разобрать ответ ИИ как JSON. Попробуйте ещё раз.");
  }

  const envelope = GeminiEnvelopeSchema.safeParse(parsedJson);
  if (!envelope.success) {
    throw new Error("Ответ ИИ не прошёл проверку структуры данных.");
  }

  if (envelope.data.status === "unreadable") {
    throw new DocumentUnreadableError(envelope.data.errorMessage);
  }

  return envelope.data.analysis;
}
