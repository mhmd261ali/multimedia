import { geometry, layers } from "./geometry";
self.onmessage = ({ data: low }: MessageEvent<boolean>) => {
  const parts = layers.map(([, , h, k]) => {
    const g = geometry(h, k === 3, low);
    return {
      index: g.index!.array,
      position: g.attributes.position.array,
      normal: g.attributes.normal.array,
      uv: g.attributes.uv.array,
    };
  });
  self.postMessage(
    { parts, low },
    {
      transfer: parts.flatMap((part) =>
        Object.values(part).map((a) => a.buffer as ArrayBuffer),
      ),
    },
  );
};
export {};
