import { ageInDays, checkStages, levelOf, stageOf, toTime } from "./age.js";
import { puff } from "./air.js";
import { dust } from "./dust.js";
import { brushFor, createProgress, type Progress } from "./progress.js";
import type { MissMe, MissMeOptions, Point, Stage } from "./types.js";

const DONE = 0.7;
const SETTLE = 4000;
const MAX_PIXELS = 4_000_000;
const HIDDEN = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;left:8px;bottom:8px;pointer-events:none";
const SHOWN = "position:absolute;left:8px;bottom:8px;pointer-events:auto;max-width:calc(100% - 16px);padding:8px 14px;font:600 14px/1.2 system-ui,sans-serif;color:#fff;background:#222;border:2px solid #fff;border-radius:6px;outline:2px solid #222;cursor:pointer";
const isCalm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function missme(element: HTMLElement, options: MissMeOptions): MissMe {
  let current = { ...options };
  let time = toTime(current.since);
  let stages = checkStages(current.stages);
  let cleaned = false;
  let teardown: (() => void) | null = null;
  let day = -1;
  let rubbed = false;
  let finish: ((byUser: boolean) => void) | null = null;
  const seed = Math.floor(Math.random() * 2 ** 31);
  const life = new AbortController();

  function measure() {
    const days = ageInDays(time, Date.now());
    const subtle = current.intensity === "subtle";
    const stage = stageOf(days, stages);
    const level = levelOf(days, stages);
    return { days, stage: subtle && stage > 1 ? 1 as const : stage, level: subtle ? Math.min(0.35, level) : level };
  }

  function describe(days: number): string {
    const { label, theme = dust } = current;
    if (typeof label === "string") return label;
    if (label) return label(days);
    return `${theme.verb ?? "Clean"} (untouched for ${days} day${days === 1 ? "" : "s"})`;
  }

  function sync() {
    teardown?.();
    teardown = null;
    finish = null;
    rubbed = false;
    const { days, stage, level } = measure();
    day = Math.floor(days);
    if (!current.disabled && !cleaned && stage > 0) mount(stage, level);
  }

  function mount(stage: Stage, level: number) {
    const theme = current.theme ?? dust;
    const events = new AbortController();
    const { signal } = events;
    const layer = document.createElement("div");
    const canvas = document.createElement("canvas");
    const button = document.createElement("button");
    const ctx = canvas.getContext("2d");
    const { position, touchAction } = element.style;
    const guard = new AbortController();
    let held = false;
    const press = current.rub === "press";
    let down: Point | null = null;
    let width = 0;
    let height = 0;
    let near = false;
    let done = false;
    let last: Point | null = null;
    let progress: Progress | null = null;
    let grid = { width: 1, height: 1 };
    let actor: { startle(): void } | void;
    let dressed = false;
    let taps = 0;
    let spot: Point | null = null;
    let settling = 0;

    layer.dataset.missme = "";
    layer.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    button.type = "button";
    button.textContent = describe(day);
    button.style.cssText = HIDDEN;
    layer.append(canvas, button);
    if (getComputedStyle(element).position === "static") element.style.position = "relative";
    element.style.touchAction = "pan-y";
    element.append(layer);

    function shapeLayer() {
      const own = getComputedStyle(element).borderRadius;
      const inner = element.children.length === 2 ? element.firstElementChild : null;
      layer.style.borderRadius = parseFloat(own) || !inner ? own : getComputedStyle(inner).borderRadius;
    }

    function paint() {
      if (done || !ctx) return;
      const nextWidth = layer.offsetWidth;
      const nextHeight = layer.offsetHeight;
      if (!near || !nextWidth || !nextHeight) return;
      if (canvas.width > 1 && nextWidth === width && nextHeight === height) return;
      const kept = rubbed && canvas.width > 1 ? copy(canvas) : null;
      width = nextWidth;
      height = nextHeight;
      shapeLayer();
      const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (width * height)));
      canvas.width = Math.max(2, Math.round(width * scale));
      canvas.height = Math.max(2, Math.round(height * scale));
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const scene = { width, height, level, stage, progress: kept ? effort() : 0, taps, random: seeded(seed) };
      if (kept && !theme.live) ctx.drawImage(kept, 0, 0, width, height);
      else theme.draw(ctx, scene);
      if (!kept || !progress) {
        grid = { width, height };
        progress = createProgress(width, height, brushFor(width, height));
      }
      if (!dressed) {
        dressed = true;
        actor = theme.dress?.(layer, scene);
      }
    }

    function effort(): number {
      return progress ? Math.min(1, progress.ratio() / DONE) : 0;
    }

    function release() {
      if (rubbed || done) return;
      canvas.width = 1;
      canvas.height = 1;
    }

    function locate(event: MouseEvent): Point {
      const box = canvas.getBoundingClientRect();
      return { x: ((event.clientX - box.left) * width) / box.width, y: ((event.clientY - box.top) * height) / box.height };
    }

    function settle() {
      if (done || !ctx || !rubbed) return;
      const old = copy(canvas);
      old.style.cssText = canvas.style.cssText;
      rubbed = false;
      taps = 0;
      progress = null;
      width = 0;
      dressed = false;
      canvas.width = 1;
      paint();
      if (isCalm() || !near) return;
      canvas.before(old);
      old.animate({ opacity: [1, 0] }, { duration: 1200 }).onfinish = () => old.remove();
      canvas.animate({ opacity: [0, 1] }, { duration: 1200 });
    }

    function leave() {
      last = null;
      clearTimeout(settling);
      if (rubbed) settling = window.setTimeout(settle, SETTLE);
    }

    function tap(event: MouseEvent) {
      if (done || !ctx || !theme.tap || !event.detail || canvas.width < 2 || button.contains(event.target as Node)) return;
      if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 10) return;
      const at = locate(event);
      spot = at;
      rubbed = true;
      if (theme.speck && !isCalm()) puff(event.clientX, event.clientY, 0, -10, 14, 20, theme.speck);
      if (theme.tap(ctx, { at, count: ++taps, progress: effort(), width, height })) finish?.(true);
    }

    function wipe(event: PointerEvent) {
      held = event.pointerType === "mouse" && event.buttons > 0;
      if (done || !ctx || !progress || canvas.width < 2) return;
      if (press && event.pointerType === "mouse" && !(event.buttons & 1)) {
        last = null;
        return;
      }
      clearTimeout(settling);
      const to = locate(event);
      const from = last;
      if (from && Math.hypot(to.x - from.x, to.y - from.y) < 2) return;
      last = to;
      spot = to;
      if (!from) return;
      rubbed = true;
      const radius = brushFor(width, height);
      const onGrid = (point: Point) => ({ x: (point.x * grid.width) / width, y: (point.y * grid.height) / height });
      progress.mark(onGrid(from), onGrid(to));
      theme.wipe(ctx, { from, to, radius, progress: effort() });
      actor?.startle();
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      if (theme.speck && !isCalm()) puff(event.clientX, event.clientY, dx, dy, Math.min(10, 2 + Math.hypot(dx, dy) / 5), radius * 1.3, theme.speck);
      if (progress.ratio() >= DONE) finish?.(true);
    }

    finish = byUser => {
      if (done) return;
      done = true;
      cleaned = true;
      clearTimeout(settling);
      const unlock = () => setTimeout(() => guard.abort(), 500);
      if (held) addEventListener("pointerup", unlock, { once: true });
      else unlock();
      events.abort();
      sizes.disconnect();
      sight.disconnect();
      actor?.startle();
      element.style.touchAction = touchAction;
      if (document.activeElement === button) {
        const added = !element.hasAttribute("tabindex");
        if (added) element.tabIndex = -1;
        element.focus({ preventScroll: true });
        if (added) element.addEventListener("blur", () => element.removeAttribute("tabindex"), { once: true });
      }
      button.remove();
      if (isCalm() || !near) {
        teardown?.();
        teardown = null;
      } else {
        const box = layer.getBoundingClientRect();
        if (theme.speck) {
          for (let i = 0; i < 16; i++) puff(box.left + Math.random() * box.width, box.top + Math.random() * box.height, 0, -8, 7, 30, theme.speck);
        }
        const over = () => {
          if (!layer.isConnected) return;
          teardown?.();
          teardown = null;
        };
        if (theme.finish) void theme.finish(layer, canvas, spot ?? { x: width / 2, y: height / 2 }).then(over, over);
        else {
          const shine = document.createElement("div");
          shine.style.cssText = "position:absolute;inset:-20% auto -20% 0;width:45%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent)";
          layer.append(shine);
          canvas.animate({ opacity: [1, 0] }, { duration: 420, fill: "forwards" });
          shine.animate({ transform: ["translateX(-120%) skewX(-18deg)", "translateX(340%) skewX(-18deg)"] }, { duration: 700, easing: "ease-out", fill: "forwards" }).onfinish = over;
        }
      }
      if (byUser) current.onClean?.();
    };

    const sizes = new ResizeObserver(paint);
    const sight = new IntersectionObserver(entries => {
      near = entries[entries.length - 1]!.isIntersecting;
      if (near) paint();
      else release();
    }, { rootMargin: "200px" });
    sizes.observe(element);
    sight.observe(element);
    element.addEventListener("pointermove", wipe, { signal, passive: true });
    element.addEventListener("pointerdown", event => {
      down = { x: event.clientX, y: event.clientY };
      held = false;
      if (event.pointerType !== "mouse") last = null;
    }, { signal, passive: true });
    element.addEventListener("pointerleave", leave, { signal });
    element.addEventListener("click", tap, { signal });
    element.addEventListener("selectstart", event => {
      const node = event.target as Node;
      const target = node instanceof Element ? node : node.parentElement;
      if (!target?.closest("input,textarea,[contenteditable]")) event.preventDefault();
    }, { signal: guard.signal });
    element.addEventListener("pointercancel", leave, { signal });
    button.addEventListener("focus", () => { button.style.cssText = SHOWN; }, { signal });
    button.addEventListener("blur", () => { button.style.cssText = HIDDEN; }, { signal });
    button.addEventListener("click", event => {
      event.stopPropagation();
      finish?.(true);
    }, { signal });
    addEventListener("beforeprint", () => { layer.style.visibility = "hidden"; }, { signal });
    addEventListener("afterprint", () => { layer.style.visibility = ""; }, { signal });

    teardown = () => {
      if (!done) guard.abort();
      done = true;
      clearTimeout(settling);
      events.abort();
      sizes.disconnect();
      sight.disconnect();
      layer.remove();
      element.style.position = position;
      element.style.touchAction = touchAction;
    };
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !cleaned && !rubbed && Math.floor(measure().days) !== day) sync();
  }, { signal: life.signal });

  sync();

  return {
    update(changes) {
      if (life.signal.aborted) return;
      const next = { ...current, ...changes };
      const nextTime = "since" in changes ? toTime(changes.since) : time;
      const nextStages = "stages" in changes ? checkStages(changes.stages) : stages;
      const moved = nextTime !== time;
      const redraw = moved || String(nextStages) !== String(stages) || next.theme !== current.theme || next.intensity !== current.intensity || !!next.disabled !== !!current.disabled || next.rub !== current.rub || (next.label !== current.label && !(typeof next.label === "function" && typeof current.label === "function"));
      current = next;
      time = nextTime;
      stages = nextStages;
      const fading = cleaned && teardown !== null && !current.disabled;
      if (moved) cleaned = false;
      if (redraw && !(fading && (!moved || measure().stage === 0))) sync();
    },
    clean() {
      if (finish) finish(false);
      else cleaned = true;
    },
    destroy() {
      life.abort();
      teardown?.();
      teardown = null;
      finish = null;
    }
  };
}

function copy(source: HTMLCanvasElement): HTMLCanvasElement {
  const target = document.createElement("canvas");
  target.width = source.width;
  target.height = source.height;
  target.getContext("2d")?.drawImage(source, 0, 0);
  return target;
}
