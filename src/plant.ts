import type { Scene, Theme } from "./types.js";

interface State {
  scene: Scene;
  health: number;
  target: number;
  taps: number;
  bloom: number;
  running: boolean;
}

type Color = readonly [number, number, number];

const SIPS = 3;
const GREEN: Color = [84, 150, 72];
const YELLOW: Color = [198, 168, 66];
const BROWN: Color = [128, 92, 58];
const plants = new WeakMap<HTMLCanvasElement, State>();
const isCalm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function mix(from: Color, to: Color, amount: number): string {
  return `rgb(${from.map((value, i) => Math.round(value + (to[i]! - value) * amount)).join(",")})`;
}

function leafColor(dry: number): string {
  return dry < 0.5 ? mix(GREEN, YELLOW, dry * 2) : mix(YELLOW, BROWN, dry * 2 - 1);
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, length: number, dry: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const belly = length * (0.36 - dry * 0.16);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.3, -belly, length * 0.75, -belly, length, dry * length * 0.18);
  ctx.bezierCurveTo(length * 0.7, belly, length * 0.3, belly, 0, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.fillStyle = "#f2709a";
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * size * 0.6, y + Math.sin(angle) * size * 0.6, size * 0.5, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = "#ffd65c";
  ctx.beginPath();
  ctx.arc(x, y, size * 0.4, 0, 7);
  ctx.fill();
}

function render(ctx: CanvasRenderingContext2D, { scene, health, bloom }: State): void {
  const { width, height, level, stage } = scene;
  const dry = level * (1 - health);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = `rgba(190,150,84,${0.14 * dry})`;
  ctx.fillRect(0, 0, width, height);
  const size = Math.min(88, height * 0.72, width * 0.4);
  const middle = width - size * 0.62;
  const floor = Math.min(height - 3, size + 12);
  const pot = size * 0.3;
  const top = floor - pot;

  ctx.fillStyle = "rgba(110,84,58,.8)";
  ctx.fillRect(middle - size * 0.42, floor, size * 0.84, 3);
  ctx.lineCap = "round";
  const color = leafColor(dry);
  [-0.42, 0.38, 0.02].forEach((lean, stem) => {
    const length = size * (stem === 2 ? 0.6 : 0.46);
    const side = lean < 0 ? -1 : 1;
    const steps = 9;
    let x = middle + lean * pot * 0.5;
    let y = top + 2;
    const spots: [number, number, number][] = [];
    ctx.strokeStyle = mix([70, 122, 58], [120, 88, 56], dry);
    ctx.lineWidth = Math.max(1.2, size * 0.026);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 1; i <= steps; i++) {
      const angle = -Math.PI / 2 + lean * (0.5 + i / steps) + side * dry * 2.5 * (i / steps) ** 1.6;
      x += (Math.cos(angle) * length) / steps;
      y += (Math.sin(angle) * length) / steps;
      ctx.lineTo(x, y);
      spots.push([x, y, angle]);
    }
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.strokeStyle = "rgba(30,40,20,.35)";
    ctx.lineWidth = 0.7;
    for (const [i, at] of [2, 4, 6, 8].entries()) {
      if (dry > 0.72 && (i + stem) % 2) continue;
      const [leafX, leafY, angle] = spots[at]!;
      const turn = i % 2 ? 0.85 : -0.85;
      const hang = Math.PI / 2 - angle;
      leaf(ctx, leafX, leafY, angle + turn * (1 - dry) + hang * dry * 0.8, size * (0.24 - i * 0.02), dry);
    }
    const [tipX, tipY, tipAngle] = spots[steps - 1]!;
    leaf(ctx, tipX, tipY, tipAngle, size * 0.18, dry);
    if (bloom > 0) flower(ctx, tipX, tipY, size * 0.1 * bloom);
  });

  ctx.fillStyle = "#b9653f";
  ctx.beginPath();
  ctx.moveTo(middle - pot * 0.62, top);
  ctx.lineTo(middle + pot * 0.62, top);
  ctx.lineTo(middle + pot * 0.44, floor);
  ctx.lineTo(middle - pot * 0.44, floor);
  ctx.fill();
  ctx.fillStyle = "#cf7a50";
  ctx.fillRect(middle - pot * 0.7, top - pot * 0.12, pot * 1.4, pot * 0.26);

  if (stage < 3) return;
  ctx.fillStyle = mix(YELLOW, BROWN, 0.6);
  ctx.strokeStyle = "rgba(30,40,20,.35)";
  ctx.lineWidth = 0.7;
  ctx.globalAlpha = Math.max(0, 1 - health * 1.6);
  for (let i = 0; i < (stage === 4 ? 7 : 3); i++) {
    const spread = ((i * 0.618) % 1) * 0.5;
    leaf(ctx, width - 14 - spread * width, height - 4 - (i % 3), Math.PI + ((i % 4) - 1.5) * 0.3, size * 0.16, 0.8);
  }
  ctx.globalAlpha = 1;
}

function grow(ctx: CanvasRenderingContext2D, state: State): void {
  if (isCalm()) {
    state.health = state.target;
    render(ctx, state);
    return;
  }
  if (state.running) return;
  state.running = true;
  const tick = () => {
    if (!ctx.canvas.isConnected || plants.get(ctx.canvas) !== state) return;
    const gap = state.target - state.health;
    state.running = Math.abs(gap) > 0.004;
    state.health = state.running ? state.health + gap * 0.14 : state.target;
    render(ctx, state);
    if (state.running) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export const plant: Theme = {
  live: true,
  verb: "Water",
  draw(ctx, scene) {
    const health = Math.min(1, scene.progress + scene.taps / SIPS);
    const state = { scene, health, target: health, taps: scene.taps, bloom: 0, running: false };
    plants.set(ctx.canvas, state);
    render(ctx, state);
  },
  wipe(ctx, { progress }) {
    const state = plants.get(ctx.canvas);
    if (!state) return;
    state.target = Math.min(1, progress + state.taps / SIPS);
    grow(ctx, state);
  },
  tap(ctx, { count, progress }) {
    const state = plants.get(ctx.canvas);
    if (!state) return false;
    state.taps = count;
    state.target = Math.min(1, progress + count / SIPS);
    grow(ctx, state);
    return state.target >= 1;
  },
  finish(_layer, canvas) {
    const ctx = canvas.getContext("2d");
    const state = plants.get(canvas);
    if (!ctx || !state) return Promise.resolve();
    state.target = 1;
    grow(ctx, state);
    const began = performance.now();
    const open = (now: number) => {
      if (!canvas.isConnected || plants.get(canvas) !== state) return;
      const time = Math.min(1, Math.max(0, now - began - 250) / 500);
      state.bloom = 1 + 2.7 * (time - 1) ** 3 + 1.7 * (time - 1) ** 2;
      render(ctx, state);
      if (time < 1) requestAnimationFrame(open);
    };
    requestAnimationFrame(open);
    return canvas.animate({ opacity: [1, 0] }, { duration: 500, delay: 1500, fill: "forwards" }).finished;
  },
  speck() {
    return Math.random() < 0.5 ? "#7cc4ee" : "#4fa3d9";
  }
};
