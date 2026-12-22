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
let motes: Mote[] = [];
let canvas: HTMLCanvasElement | null = null;
let before = 0;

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
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000";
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
  const scale = Math.min(devicePixelRatio || 1, 2);
  const width = Math.round(innerWidth * scale);
  const height = Math.round(innerHeight * scale);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const step = Math.min(3, Math.max(0, now - before) / 16.7);
  before = now;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const mote of motes) {
    mote.vx = mote.vx * 0.96 ** step + (Math.random() - 0.5) * 0.16 * step;
    mote.vy = mote.vy * 0.97 ** step + 0.045 * step;
    mote.x += mote.vx * step;
    mote.y += mote.vy * step;
    mote.life -= mote.fade * step;
    ctx.globalAlpha = Math.max(0, mote.life) * 0.8;
    ctx.fillStyle = mote.color;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.size, 0, 7);
    ctx.fill();
  }
  motes = motes.filter(mote => mote.life > 0 && mote.y < innerHeight + 10);
  requestAnimationFrame(drift);
}
