type Part = {
  index: Uint16Array | Uint32Array;
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
};
export let buffers: { low: boolean; parts: Part[] } | undefined;
export function prepareLens() {
  return new Promise<void>((resolve) => {
    try {
      const worker = new Worker(new URL("./lens.worker.ts", import.meta.url), {
        type: "module",
      });
      const finish = () => {
        clearTimeout(timer);
        worker.terminate();
        resolve();
      };
      const timer = setTimeout(finish, 4000);
      worker.onerror = finish;
      worker.onmessage = (e) => {
        buffers = e.data;
        finish();
      };
      worker.postMessage(innerWidth < 950);
    } catch {
      resolve();
    }
  });
}
