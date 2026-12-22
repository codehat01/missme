interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  fade: number;
  color: string;
}

const LIMIT = 700;
const CELL = 64;
let motes: Mote[] = [];
let canvas: HTMLCanvasElement | null = null;
let before = 0;
let area = { left: 0, top: 0, right: 0, bottom: 0 };

export function puff(x: number, y: number, dx: number, dy: number, count: number, spread: number, color: () => string): void {
  for (let i = 0; i < count && motes.length < LIMIT; i++) {
    motes.push({
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread,
      vx: dx * 0.12 + (Math.random() - 0.5) * 2.4,
      vy: dy * 0.12 - Math.random() * 1.8,
      size: 0.6 + Math.random() ** 3 * 3,
      life: 1,
      fade: 0.008 + Math.random() * 0.016,
      color: color()
    });
  }
  if (canvas || !motes.length) return;
  canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.missmeAir = "";
  canvas.style.cssText = "position:fixed;pointer-events:none;z-index:2147483000";
  area = { left: 0, top: 0, right: 0, bottom: 0 };
  document.body.append(canvas);
  before = performance.now();
  requestAnimationFrame(drift);
}

function drift(now: number): void {
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx || !motes.length) {
    canvas?.remove();
    canvas = null;
    motes = [];
    return;
  }
  const step = Math.min(3, Math.max(0, now - before) / 16.7);
  before = now;
  for (const mote of motes) {
    mote.vx = mote.vx * 0.96 ** step + (Math.random() - 0.5) * 0.16 * step;
    mote.vy = mote.vy * 0.97 ** step + 0.045 * step;
    mote.x += mote.vx * step;
    mote.y += mote.vy * step;
    mote.life -= mote.fade * step;
  }
  motes = motes.filter(mote => mote.life > 0 && mote.y < innerHeight + 10);
  frame(canvas);
  ctx.setTransform(1, 0, 0, 1, -area.left, -area.top);
  ctx.clearRect(area.left, area.top, canvas.width, canvas.height);
  for (const mote of motes) {
    ctx.globalAlpha = Math.max(0, mote.life) * 0.8;
    ctx.fillStyle = mote.color;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.size, 0, 7);
    ctx.fill();
  }
  requestAnimationFrame(drift);
}

function frame(target: HTMLCanvasElement): void {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const { x, y } of motes) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  const low = (value: number) => Math.max(0, Math.floor((value - 4) / CELL) * CELL);
  const high = (value: number, max: number) => Math.min(max, Math.ceil((value + 4) / CELL) * CELL);
  const need = { left: low(left), top: low(top), right: high(right, innerWidth), bottom: high(bottom, innerHeight) };
  const width = need.right - need.left;
  const height = need.bottom - need.top;
  if (width <= 0 || height <= 0) return;
  const fits = need.left >= area.left && need.top >= area.top && need.right <= area.right && need.bottom <= area.bottom;
  if (fits && target.width * target.height < width * height * 2.5) return;
  area = need;
  target.width = width;
  target.height = height;
  target.style.left = `${need.left}px`;
  target.style.top = `${need.top}px`;
}
