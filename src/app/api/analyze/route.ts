import { NextResponse } from "next/server";
import {
  AiServiceConfigError,
  DocumentUnreadableError,
  analyzeDocumentImages,
} from "@/lib/gemini";
import { AnalyzeRequestSchema } from "@/lib/schema";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Некорректный формат запроса. Ожидался JSON." },
      { status: 400 },
    );
  }

  const parsedRequest = AnalyzeRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    const firstIssue = parsedRequest.error.issues[0]?.message;
    return NextResponse.json(
      { error: firstIssue || "Проверьте загруженные фотографии и попробуйте снова." },
      { status: 400 },
    );
  }

  try {
    const analysis = await analyzeDocumentImages(parsedRequest.data);
    return NextResponse.json(analysis, { status: 200 });
  } catch (error) {
    if (error instanceof DocumentUnreadableError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    if (error instanceof AiServiceConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    const message =
      error instanceof Error
        ? error.message
        : "Не удалось расшифровать документ. Попробуйте ещё раз.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
