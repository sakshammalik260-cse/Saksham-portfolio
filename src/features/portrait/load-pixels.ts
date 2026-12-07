import type { PixelSource } from "./sampling";

export async function loadPortraitPixels(
  signal: AbortSignal,
): Promise<PixelSource> {
  const response = await fetch("/images/portrait/portrait-map.png", { signal });
  if (!response.ok) throw new Error("Portrait image unavailable");
  const blob = await response.blob();
  return decodePortraitBlob(blob, signal);
}

export async function decodePortraitBlob(
  blob: Blob,
  signal: AbortSignal,
): Promise<PixelSource> {
  const bitmap = await createImageBitmap(blob);
  try {
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Image sampling unavailable");
    context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height);
    return { width: bitmap.width, height: bitmap.height, data: pixels.data };
  } finally {
    bitmap.close();
  }
}
