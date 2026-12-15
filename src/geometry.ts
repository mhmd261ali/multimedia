import * as T from "three";
export const layers = [
  [2.86, 1.06, 0.21, 0],
  [2.69, 1.055, 0.028, 2],
  [2.55, 1.04, 0.17, 1],
  [1.9, 0.99, 0.36, 3],
  [1.29, 0.94, 0.06, 2],
  [1.14, 0.96, 0.16, 0],
  [0.6, 0.86, -0.23, 3],
  [0, 1, 0.17, 0],
  [-0.13, 1, 0.032, 2],
  [-0.74, 0.96, 0.38, 3],
  [-1.42, 1.05, 0.15, 4],
  [-1.72, 1.06, 0.38, 1],
  [-1.97, 1.05, 0.045, 2],
  [-2.48, 0.94, 0.28, 3],
  [-2.98, 1, 0.16, 0],
  [-3.1, 1, 0.04, 2],
];
export function geometry(h: number, glass: boolean, low: boolean) {
  const points: T.Vector2[] = [];
  const add = (r: number, y: number) => points.push(new T.Vector2(r, y));
  if (glass) {
    for (let i = 0; i <= 24; i++) {
      const x = i / 24;
      add(1.55 * x, -0.065 - Math.abs(h) * 0.47 * (1 - x * x));
    }
    for (let i = 24; i >= 0; i--) {
      const x = i / 24;
      add(1.55 * x, 0.065 + h * 0.76 * (1 - x * x) + (h < 0 ? 0.19 : 0));
    }
  } else {
    const b = h / 2,
      d = Math.min(0.024, b * 0.6);
    add(1.39, -b);
    add(1.57, -b);
    add(1.6, d - b);
    add(1.6, b - d);
    add(1.57, b);
    add(1.5, b);
    add(1.48, b - d);
    add(1.39, b - d);
    add(1.39, -b);
  }
  return new T.LatheGeometry(points, low ? 72 : 160);
}
