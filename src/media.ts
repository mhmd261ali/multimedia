import { cameraClips, gallery, projects } from "./data";

// Share each decoded poster across scroll transitions and WebGL remounts.
const images = new Map<string, Promise<HTMLImageElement>>();
function imageQueue() {
  let worker: Worker | undefined;
  const pending = new Map<string, (blob?: Blob) => void>();
  try {
    worker = new Worker(new URL("./media.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = ({ data }) => {
      pending.get(data.src)?.(data.blob);
      pending.delete(data.src);
    };
    worker.onerror = () => {
      worker?.terminate();
      worker = undefined;
      pending.forEach((done) => done());
      pending.clear();
    };
  } catch {}
  return (src: string) => {
    const cached = images.get(src);
    if (cached) return cached;
    const result = new Promise<Blob | undefined>((resolve) => {
      if (!worker) return resolve(undefined);
      pending.set(src, resolve);
      worker.postMessage(src);
    }).then(async (blob) => {
      const img = new Image();
      img.src = blob ? URL.createObjectURL(blob) : src;
      await img.decode().catch(() => {});
      return img;
    });
    images.set(src, result);
    return result;
  };
}
export const loadImage = imageQueue();
const camera = imageQueue();
export const opening = loadImage(gallery[0].posterUrl);
export const cameraFrame = camera("/cinema-camera.png");
export const cameraImages = Promise.all([
  cameraFrame,
  ...cameraClips.map((c) => camera(c.posterUrl)),
]);
// Keep speculative requests bounded on mobile connections.
async function warmGallery() {
  await opening;
  // Work can be opened directly, before the service images finish loading.
  void loadImage(projects[0].posterUrl);
  for (const item of gallery.slice(1)) await loadImage(item.posterUrl);
}
void warmGallery();
