import type { Point } from "./types.js";

export interface Progress {
  mark(from: Point, to: Point): void;
  ratio(): number;
}

export function brushFor(width: number, height: number): number {
  return Math.min(60, Math.max(8, Math.min(width, height) * 0.12));
}

export function createProgress(width: number, height: number, radius: number): Progress {
  const cell = radius * 0.6;
  const cols = Math.max(1, Math.ceil(width / cell));
  const rows = Math.max(1, Math.ceil(height / cell));
  const seen = new Uint8Array(cols * rows);
  let count = 0;
  const clamp = (value: number, max: number) => Math.min(max - 1, Math.max(0, Math.floor(value / cell)));
  return {
    mark(from, to) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const length = dx * dx + dy * dy;
      const right = clamp(Math.max(from.x, to.x) + radius, cols);
      const bottom = clamp(Math.max(from.y, to.y) + radius, rows);
      for (let row = clamp(Math.min(from.y, to.y) - radius, rows); row <= bottom; row++) {
        for (let col = clamp(Math.min(from.x, to.x) - radius, cols); col <= right; col++) {
          const index = row * cols + col;
          if (seen[index]) continue;
          const x = (col + 0.5) * cell;
          const y = (row + 0.5) * cell;
          const t = length ? Math.min(1, Math.max(0, ((x - from.x) * dx + (y - from.y) * dy) / length)) : 0;
          if (Math.hypot(x - from.x - dx * t, y - from.y - dy * t) > radius) continue;
          seen[index] = 1;
          count++;
        }
      }
    },
    ratio: () => count / seen.length
  };
}
