self.onmessage = async ({ data: src }: MessageEvent<string>) => {
  try {
    const response = await fetch(src, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw Error();
    self.postMessage({ src, blob: await response.blob() });
  } catch {
    self.postMessage({ src });
  }
};
export {};
