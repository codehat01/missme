import { expect, test } from "vitest";
import { brushFor, createProgress } from "../../src/progress.js";

test("rubbing the same place does not add progress", () => {
  const progress = createProgress(400, 200, 24);
  progress.mark({ x: 50, y: 50 }, { x: 150, y: 50 });
  const once = progress.ratio();
  progress.mark({ x: 150, y: 50 }, { x: 50, y: 50 });
  expect(once).toBeGreaterThan(0);
  expect(progress.ratio()).toBe(once);
});

test("covering everything reaches one", () => {
  const progress = createProgress(400, 200, 24);
  for (let y = 0; y <= 200; y += 20) progress.mark({ x: 0, y }, { x: 400, y });
  expect(progress.ratio()).toBe(1);
});

test("strokes far outside are harmless", () => {
  const progress = createProgress(100, 100, 12);
  progress.mark({ x: -900, y: -900 }, { x: -800, y: -900 });
  expect(progress.ratio()).toBe(0);
});

test("one pass over a short row does not finish it", () => {
  const radius = brushFor(800, 48);
  const progress = createProgress(800, 48, radius);
  progress.mark({ x: 0, y: 24 }, { x: 800, y: 24 });
  expect(progress.ratio()).toBeLessThan(0.7);
});
