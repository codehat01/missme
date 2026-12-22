export type Since = Date | string | number | null | undefined;
export type Stages = readonly [dust: number, web: number, paper: number, spider: number];
export type Stage = 0 | 1 | 2 | 3 | 4;

export interface Point {
  x: number;
  y: number;
}

export interface Scene {
  width: number;
  height: number;
  level: number;
  stage: Stage;
  progress: number;
  taps: number;
  random: () => number;
}

export interface Stroke {
  from: Point;
  to: Point;
  radius: number;
  progress: number;
}

export interface Tap {
  at: Point;
  count: number;
  progress: number;
  width: number;
  height: number;
}

export interface Theme {
  live?: boolean;
  verb?: string;
  draw(ctx: CanvasRenderingContext2D, scene: Scene): void;
  wipe(ctx: CanvasRenderingContext2D, stroke: Stroke): void;
  tap?(ctx: CanvasRenderingContext2D, tap: Tap): boolean;
  finish?(layer: HTMLElement, canvas: HTMLCanvasElement, at: Point): Promise<unknown>;
  dress?(layer: HTMLElement, scene: Scene): { startle(): void } | void;
  speck?(): string;
}

export interface MissMeOptions {
  since: Since;
  onClean?: (() => void) | undefined;
  stages?: Stages | undefined;
  intensity?: "subtle" | "full" | undefined;
  theme?: Theme | undefined;
  disabled?: boolean | undefined;
  rub?: "hover" | "press" | undefined;
  label?: string | ((days: number) => string) | undefined;
}

export interface MissMe {
  update(options: Partial<MissMeOptions>): void;
  clean(): void;
  destroy(): void;
}
