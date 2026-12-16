async function thumbnail(blob: Blob) {
  const image = await createImageBitmap(blob);
  try {
    if (image.width <= 720) return blob;
    const canvas = new OffscreenCanvas(
      720,
      Math.round((720 * image.height) / image.width),
    );
    const context = canvas.getContext("2d");
    if (!context) return blob;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await canvas.convertToBlob({ type: "image/jpeg", quality: 0.93 });
  } finally {
    image.close();
  }
}

self.onmessage = async ({ data: src }: MessageEvent<string>) => {
  try {
    const response = await fetch(src, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw Error();
    const original = await response.blob();
    // Keep large reel covers out of the UI thread and GPU at full resolution.
    const blob =
      src.startsWith("/reels/") && original.size > 200_000
        ? await thumbnail(original).catch(() => original)
        : original;
    self.postMessage({ src, blob });
  } catch {
    self.postMessage({ src });
  }
};
export {};
