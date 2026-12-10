export interface CompressedImage {
  id: string;
  name: string;
  mimeType: "image/jpeg";
  data: string;
  previewUrl: string;
  originalSizeBytes: number;
  compressedSizeBytes: number;
}

const MAX_WIDTH = 1600;
const JPEG_QUALITY = 0.85;

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Не удалось прочитать изображение «${file.name}»`));
    };
    img.src = objectUrl;
  });
}

function canvasToJpegBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Не удалось сжать изображение в JPEG"));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      JPEG_QUALITY,
    );
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Ошибка чтения сжатого изображения"));
        return;
      }
      const commaIndex = reader.result.indexOf(",");
      if (commaIndex === -1) {
        reject(new Error("Некорректный формат данных изображения"));
        return;
      }
      resolve(reader.result.slice(commaIndex + 1));
    };
    reader.onerror = () => reject(new Error("Ошибка чтения файла"));
    reader.readAsDataURL(blob);
  });
}

export async function compressImageFile(file: File): Promise<CompressedImage> {
  if (!file.type.startsWith("image/")) {
    throw new Error(`Файл «${file.name}» не является изображением`);
  }

  let width = 0;
  let height = 0;
  let drawSource: CanvasImageSource;
  let cleanupBitmap: (() => void) | undefined;

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
      drawSource = bitmap;
      cleanupBitmap = () => bitmap.close();
    } catch {
      const img = await loadImageElement(file);
      width = img.naturalWidth;
      height = img.naturalHeight;
      drawSource = img;
    }
  } else {
    const img = await loadImageElement(file);
    width = img.naturalWidth;
    height = img.naturalHeight;
    drawSource = img;
  }

  try {
    if (width <= 0 || height <= 0) {
      throw new Error(`Изображение «${file.name}» повреждено`);
    }

    const scale = width > MAX_WIDTH ? MAX_WIDTH / width : 1;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Браузер не поддерживает Canvas 2D для сжатия фото");
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(drawSource, 0, 0, targetWidth, targetHeight);

    const jpegBlob = await canvasToJpegBlob(canvas);
    const base64 = await blobToBase64(jpegBlob);
    const previewUrl = URL.createObjectURL(jpegBlob);

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      name: file.name || "document.jpg",
      mimeType: "image/jpeg",
      data: base64,
      previewUrl,
      originalSizeBytes: file.size,
      compressedSizeBytes: jpegBlob.size,
    };
  } finally {
    cleanupBitmap?.();
  }
}
