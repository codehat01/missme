import type { Since, Stage, Stages } from "./types.js";

const DAY = 86_400_000;
export const defaultStages: Stages = [7, 30, 60, 90];

export function toTime(since: Since): number | null {
  if (since === null || since === undefined || since === "") return null;
  const time = since instanceof Date ? since.getTime() : new Date(since).getTime();
  if (Number.isNaN(time)) {
    console.warn(`missme: could not read the date "${String(since)}", so the element stays clean.`);
    return null;
  }
  return time;
}

export function ageInDays(time: number | null, now: number): number {
  return time === null ? 0 : Math.max(0, (now - time) / DAY);
}

export function checkStages(stages: Stages | undefined): Stages {
  if (!stages) return defaultStages;
  const valid = stages.length === 4 && stages.every((day, i) => day > 0 && (i === 0 || day >= stages[i - 1]!));
  if (valid) return stages;
  console.warn("missme: stages must be four positive numbers of days in rising order. Using the defaults.");
  return defaultStages;
}

export function stageOf(days: number, stages: Stages): Stage {
  return stages.filter(day => days >= day).length as Stage;
}

export function levelOf(days: number, stages: Stages): number {
  if (days < stages[0]) return 0;
  const span = stages[3] - stages[0];
  return span ? Math.min(1, 0.3 + (0.7 * (days - stages[0])) / span) : 1;
}
