import { useEffect, useRef } from "react";

let worker: Worker | undefined;
let nextId = 0;
const pending = new Map<number, (blob?: Blob) => void>();

function buffer(src: string, done: (blob?: Blob) => void) {
  const id = ++nextId;
  try {
    if (!worker) {
      worker = new Worker(new URL("./reels.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.onmessage = ({ data }) => {
        const receive = pending.get(data.id);
        pending.delete(data.id);
        receive?.(data.blob);
      };
      worker.onerror = () => {
        worker?.terminate();
        worker = undefined;
        pending.forEach((receive) => receive());
        pending.clear();
      };
    }
    pending.set(id, done);
    worker.postMessage({ id, src });
  } catch {
    pending.delete(id);
    done();
  }
  return () => {
    if (pending.delete(id)) worker?.postMessage({ id });
  };
}

// Buffer upcoming reels off the UI thread. If navigation outruns the worker,
// let the player stream immediately instead of waiting for the entire MP4.
export function useReel(
  video: HTMLVideoElement | null,
  src: string,
  active: boolean,
) {
  const stream = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!video || !src) return;
    let url: string | undefined;
    let cancel: (() => void) | undefined;
    video.preload = "auto";
    const attach = (blob?: Blob) => {
      if (blob) url = URL.createObjectURL(blob);
      video.src = url ?? src;
    };
    stream.current = () => {
      if (video.hasAttribute("src")) return;
      cancel?.();
      attach();
    };
    // Give the active-player effect first choice of direct streaming.
    let disposed = false;
    queueMicrotask(() => {
      if (!disposed && !video.hasAttribute("src")) cancel = buffer(src, attach);
    });
    return () => {
      disposed = true;
      stream.current = null;
      cancel?.();
      video.pause();
      video.removeAttribute("src");
      video.load();
      if (url) URL.revokeObjectURL(url);
    };
  }, [video, src]);
  useEffect(() => {
    if (active) stream.current?.();
  }, [video, src, active]);
}
