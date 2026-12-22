import type { Scene, Theme } from "./types.js";

const webSize = (width: number, height: number) => Math.min(110, Math.min(width, height) * 0.5);

function web(ctx: CanvasRenderingContext2D, width: number, size: number, random: () => number): void {
  const spokes = [0, 0.32, 0.68, 1.04, 1.33, Math.PI / 2].map(angle => ({ angle, reach: size * (0.8 + random() * 0.25) }));
  ctx.save();
  ctx.translate(width, 0);
  ctx.scale(-1, 1);
  ctx.strokeStyle = "rgba(255,255,255,.85)";
  ctx.shadowColor = "rgba(50,45,35,.75)";
  ctx.shadowBlur = 2;
  ctx.beginPath();
  for (const { angle, reach } of spokes) {
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
  }
  for (let ring = 0.22; ring < 0.95; ring += 0.17) {
    spokes.forEach(({ angle, reach }, i) => {
      const x = Math.cos(angle) * reach * ring;
      const y = Math.sin(angle) * reach * ring;
      const last = spokes[i - 1];
      if (!last) return ctx.moveTo(x, y);
      const middle = (angle + last.angle) / 2;
      const sag = ((reach + last.reach) / 2) * ring * 0.84;
      ctx.quadraticCurveTo(Math.cos(middle) * sag, Math.sin(middle) * sag, x, y);
    });
  }
  ctx.stroke();
  ctx.restore();
}

const NS = "http://www.w3.org/2000/svg";
const legs = "M9 71 3 66 1 71M9 74 2 73 0 79M9 77 3 80 3 86M15 71 21 66 23 71M15 74 22 73 24 79M15 77 21 80 21 86";

function shape(name: string, attributes: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(NS, name);
  for (const key in attributes) node.setAttribute(key, String(attributes[key]));
  return node;
}

function spider(layer: HTMLElement, { width, height }: Scene): { startle(): void } {
  const svg = shape("svg", { viewBox: "0 0 24 92", width: 24 });
  svg.append(
    shape("path", { d: "M12 0V66", stroke: "#8d8675" }),
    shape("path", { d: legs, fill: "none", stroke: "#1d1a17", "stroke-width": 1.5, "stroke-linecap": "round" }),
    shape("circle", { cx: 12, cy: 77, r: 5.4, fill: "#1d1a17" }),
    shape("circle", { cx: 12, cy: 70, r: 3.2, fill: "#1d1a17" })
  );
  const size = Math.min(92, height * 0.55);
  svg.style.cssText = `position:absolute;top:0;right:${Math.round(webSize(width, height) * 0.95)}px;height:${size}px;width:auto;filter:drop-shadow(0 0 1px #fff8)`;
  layer.append(svg);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calm) svg.animate({ transform: ["translateY(-110%)", "none"] }, { duration: 1400, easing: "cubic-bezier(.3,1.5,.6,1)" });
  let gone = false;
  return {
    startle() {
      if (gone) return;
      gone = true;
      if (calm) return svg.remove();
      svg.animate({ transform: ["none", "translateY(-110%)"] }, { duration: 380, easing: "ease-in", fill: "forwards" }).onfinish = () => svg.remove();
    }
  };
}

const TILE = 256;
let grainTile: HTMLCanvasElement | null = null;

function grain(): HTMLCanvasElement {
  if (grainTile) return grainTile;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TILE * 2;
  const ctx = canvas.getContext("2d")!;
  for (let i = 0; i < TILE * TILE * 0.065; i++) {
    const tone = Math.floor(90 + Math.random() * 130);
    const size = 1 + Math.random() ** 4 * 4;
    ctx.fillStyle = `rgba(${tone},${tone - 7},${tone - 22},${0.2 + Math.random() * 0.45})`;
    ctx.fillRect(Math.random() * TILE * 2, Math.random() * TILE * 2, size, size);
  }
  grainTile = canvas;
  return canvas;
}

export const dust: Theme = {
  verb: "Dust off",
  draw(ctx, { width, height, level, stage, random }) {
    if (stage >= 3) {
      ctx.fillStyle = "rgba(190,150,70,.1)";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.fillStyle = `rgba(139,130,112,${0.09 + level * 0.09})`;
    ctx.fillRect(0, 0, width, height);
    const spot = Math.max(60, Math.sqrt((width * height) / 8));
    for (let top = 0; top < height; top += spot) {
      for (let left = 0; left < width; left += spot) {
        const x = left + random() * spot;
        const y = top + random() * spot;
        const radius = spot * (0.4 + random() * 0.4);
        const blot = ctx.createRadialGradient(x, y, 0, x, y, radius);
        blot.addColorStop(0, `rgba(122,113,96,${0.09 * level * random()})`);
        blot.addColorStop(1, "rgba(122,113,96,0)");
        ctx.fillStyle = blot;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }
    const tile = ctx.createPattern(grain(), "repeat");
    if (tile) {
      tile.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, random() * TILE, random() * TILE]));
      ctx.globalAlpha = 0.35 + level * 0.65;
      ctx.fillStyle = tile;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 24 * level; i++) {
      const x = random() * width;
      const y = random() * height;
      ctx.strokeStyle = `rgba(92,84,70,${0.2 + random() * 0.3})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 12 * random(), y - 9, x + 15, y + 12 * random(), x + 8 + random() * 14, y + 5);
      ctx.stroke();
    }
    ctx.lineWidth = 1.1;
    if (stage >= 2) web(ctx, width, webSize(width, height), random);
  },
  wipe(ctx, { from, to, radius }) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy) || 1;
    const nx = -dy / distance;
    const ny = dx / distance;
    ctx.lineCap = "round";
    ctx.globalCompositeOperation = "destination-out";
    const gap = Math.max(1.5, radius / 8);
    for (let offset = -radius; offset <= radius; offset += gap) {
      const strength = 1 - Math.abs(offset) / radius;
      ctx.strokeStyle = `rgba(0,0,0,${0.3 + strength * (0.36 + Math.random() * 0.24)})`;
      ctx.lineWidth = gap * (1 + Math.random());
      ctx.beginPath();
      ctx.moveTo(from.x + nx * offset, from.y + ny * offset);
      ctx.lineTo(to.x + nx * offset, to.y + ny * offset);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    const crumbs = Math.min(60, distance / 2);
    for (let i = 0; i < crumbs; i++) {
      const along = Math.random();
      const side = (i % 2 ? 1 : -1) * radius * (1 + Math.random() * 0.25);
      ctx.fillStyle = `rgba(104,96,80,${0.12 + Math.random() * 0.22})`;
      ctx.beginPath();
      ctx.arc(from.x + dx * along + nx * side, from.y + dy * along + ny * side, 0.5 + Math.random() * 1.3, 0, 7);
      ctx.fill();
    }
  },
  dress(layer, scene) {
    if (scene.stage >= 4 && scene.width > 120 && scene.height > 60) return spider(layer, scene);
  },
  speck() {
    const tone = Math.floor(150 + Math.random() * 60);
    return `rgb(${tone},${tone - 8},${tone - 26})`;
  }
};
