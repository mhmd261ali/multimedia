const requests = new Map<number, AbortController>();

self.onmessage = async ({
  data,
}: MessageEvent<{ id: number; src?: string }>) => {
  const { id, src } = data;
  if (!src) {
    requests.get(id)?.abort();
    return;
  }
  const controller = new AbortController();
  requests.set(id, controller);
  try {
    const response = await fetch(src, {
      signal: controller.signal,
      priority: "low",
    });
    if (response.status !== 200) throw Error();
    const blob = await response.blob();
    self.postMessage({ id, blob });
  } catch {
    if (!controller.signal.aborted) self.postMessage({ id });
  } finally {
    requests.delete(id);
  }
};
export {};
