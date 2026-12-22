import type { Point, Scene, Theme } from "./types.js";

const HITS = 3;

function fern(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, length: number, depth: number, random: () => number): void {
  const steps = Math.max(3, Math.round(length / 9));
  for (let i = 1; i <= steps; i++) {
    angle += (random() - 0.5) * 0.22;
    ctx.moveTo(x, y);
    x += (Math.cos(angle) * length) / steps;
    y += (Math.sin(angle) * length) / steps;
    ctx.lineTo(x, y);
    if (depth > 0) {
      const branch = length * 0.38 * (1 - i / (steps + 1));
      if (branch > 4) {
        fern(ctx, x, y, angle + 0.95, branch, depth - 1, random);
        fern(ctx, x, y, angle - 0.95, branch, depth - 1, random);
      }
    }
  }
}

function crack(ctx: CanvasRenderingContext2D, at: Point, reach: number): void {
  const arms = 7 + Math.floor(Math.random() * 3);
  const paths: Point[][] = [];
  for (let arm = 0; arm < arms; arm++) {
    let angle = ((arm + Math.random() * 0.6) / arms) * Math.PI * 2;
    const path = [at];
    const length = reach * (0.55 + Math.random() * 0.45);
    for (let step = 1; step <= 6; step++) {
      angle += (Math.random() - 0.5) * 0.5;
      const last = path[path.length - 1]!;
      path.push({ x: last.x + (Math.cos(angle) * length) / 6, y: last.y + (Math.sin(angle) * length) / 6 });
    }
    paths.push(path);
  }
  const trace = () => {
    ctx.beginPath();
    for (const path of paths) path.forEach((point, i) => (i ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
    for (const ring of [1, 2]) {
      paths.forEach((path, i) => {
        if (Math.random() < 0.3) return;
        const next = paths[(i + 1) % paths.length]!;
        ctx.moveTo(path[ring]!.x, path[ring]!.y);
        ctx.lineTo(next[ring]!.x, next[ring]!.y);
      });
    }
    ctx.stroke();
  };
  ctx.save();
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(40,80,110,.5)";
  ctx.lineWidth = 2.4;
  trace();
  ctx.strokeStyle = "rgba(255,255,255,.95)";
  ctx.lineWidth = 1.1;
  trace();
  ctx.restore();
}

export const ice: Theme = {
  verb: "Break the ice",
  draw(ctx, { width, height, level, stage, random }: Scene) {
    ctx.fillStyle = `rgba(150,196,222,${0.05 + level * 0.06})`;
    ctx.fillRect(0, 0, width, height);
    const edge = Math.min(70, Math.min(width, height) * (0.16 + level * 0.18));
    const rim = Math.min(0.6, 16 / edge);
    const sides: [number, number, number, number, number, number, number, number][] = [
      [0, 0, 0, edge, 0, 0, width, edge],
      [0, height, 0, height - edge, 0, height - edge, width, edge],
      [0, 0, edge, 0, 0, 0, edge, height],
      [width, 0, width - edge, 0, width - edge, 0, edge, height]
    ];
    for (const [x0, y0, x1, y1, x, y, w, h] of sides) {
      const frost = ctx.createLinearGradient(x0, y0, x1, y1);
      frost.addColorStop(0, `rgba(214,236,248,${0.35 + level * 0.4})`);
      frost.addColorStop(rim, `rgba(214,236,248,${0.05 + level * 0.04})`);
      frost.addColorStop(1, "rgba(214,236,248,0)");
      ctx.fillStyle = frost;
      ctx.fillRect(x, y, w, h);
    }
    const glare = ctx.createLinearGradient(0, 0, width, height);
    for (const [at, strength] of [[0.18, 0], [0.24, 0.1], [0.3, 0.02], [0.34, 0.08], [0.38, 0]] as const) {
      glare.addColorStop(at, `rgba(255,255,255,${strength * level})`);
    }
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, width, height);
    const around = 2 * (width + height);
    const count = Math.min(90, Math.round((around / 62) * (0.6 + level)));
    for (const [color, line, shift] of [["rgba(70,120,150,.2)", 1.2, 0.7], ["rgba(255,255,255,.5)", 0.7, 0]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = line;
      ctx.beginPath();
      const same = echo(seedOf(width, height));
      for (let i = 0; i < count; i++) {
        let along = ((i + same()) / count) * around;
        const length = edge * (0.45 + same() * 0.6);
        const lean = (same() - 0.5) * 0.9;
        if (along < width) fern(ctx, along + shift, shift, Math.PI / 2 + lean, length, 1, same);
        else if ((along -= width) < height) fern(ctx, width + shift, along + shift, Math.PI + lean, length, 1, same);
        else if ((along -= height) < width) fern(ctx, along + shift, height + shift, -Math.PI / 2 + lean, length, 1, same);
        else fern(ctx, shift, along - width + shift, lean, length, 1, same);
      }
      ctx.stroke();
    }
    if (stage < 4 || height < 60) return;
    for (let x = 6; x < width - 6; x += 10 + random() * 16) {
      const half = 2.5 + random() * 3;
      const length = 8 + random() ** 2 * Math.min(34, height * 0.2);
      const body = ctx.createLinearGradient(x - half, 0, x + half, 0);
      body.addColorStop(0, "rgba(120,170,200,.75)");
      body.addColorStop(0.4, "rgba(250,254,255,.95)");
      body.addColorStop(1, "rgba(140,188,214,.75)");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(x - half, 0);
      ctx.quadraticCurveTo(x - half * 0.4, length * 0.6, x, length);
      ctx.quadraticCurveTo(x + half * 0.4, length * 0.6, x + half, 0);
      ctx.fill();
    }
  },
  wipe(ctx, { from, to, radius }) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    for (const [size, strength] of [[2, 0.18], [1.5, 0.28], [1, 0.4]] as const) {
      ctx.strokeStyle = `rgba(0,0,0,${strength})`;
      ctx.lineWidth = radius * size;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    ctx.restore();
  },
  tap(ctx, { at, count, width, height }) {
    crack(ctx, at, Math.hypot(width, height) * (0.22 + count * 0.12));
    return count >= HITS;
  },
  finish(layer, canvas, at) {
    layer.style.overflow = "visible";
    const { offsetWidth: width, offsetHeight: height } = layer;
    const reach = width + height;
    const count = 13;
    const angles = Array.from({ length: count }, (_, i) => ((i + Math.random() * 0.7) / count) * Math.PI * 2);
    const moves = angles.map((angle, i) => {
      const next = i + 1 < count ? angles[i + 1]! : angles[0]! + Math.PI * 2;
      const shard = document.createElement("canvas");
      shard.width = canvas.width;
      shard.height = canvas.height;
      shard.getContext("2d")?.drawImage(canvas, 0, 0);
      const corner = (a: number) => `${at.x + Math.cos(a) * reach}px ${at.y + Math.sin(a) * reach}px`;
      const middle = (angle + next) / 2;
      shard.style.cssText = `position:absolute;inset:0;width:100%;height:100%;transform-origin:${at.x + Math.cos(middle) * 60}px ${at.y + Math.sin(middle) * 60}px`;
      shard.style.clipPath = `polygon(${at.x}px ${at.y}px,${corner(angle)},${corner(middle)},${corner(next)})`;
      layer.append(shard);
      const x = Math.cos(middle) * (30 + Math.random() * 50);
      const y = Math.sin(middle) * 26;
      return shard.animate(
        [
          { transform: "none", opacity: 1, easing: "cubic-bezier(.2,.7,.5,1)" },
          { transform: `translate(${x * 0.5}px,${y - 10}px) rotate(${(Math.random() - 0.5) * 10}deg)`, opacity: 1, offset: 0.28, easing: "cubic-bezier(.5,0,.9,.6)" },
          { transform: `translate(${x}px,${y + 170 + Math.random() * 90}px) rotate(${(Math.random() - 0.5) * 70}deg)`, opacity: 0 }
        ],
        { duration: 620 + Math.random() * 260, fill: "forwards" }
      ).finished;
    });
    canvas.style.visibility = "hidden";
    return Promise.all(moves);
  },
  speck() {
    return Math.random() < 0.5 ? "#f4fbff" : "#b9dcec";
  }
};

function seedOf(width: number, height: number): number {
  return Math.imul(Math.round(width) + 1, 73856093) ^ Math.imul(Math.round(height) + 1, 19349663);
}

function echo(seed: number): () => number {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}
