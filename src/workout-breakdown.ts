/** Shared by the browser, the offline kit and muscle-map/exercises. */
import { find, groups } from "./core.js";
import type { ListedExercise } from "./exercise-list.js";

// A skin area can share its ID with a group (chest, lower back). Keep those
// colors for existing body maps, without counting the group as another muscle.
const groupAreas = new Set(Object.entries(groups()).filter(([id, members]) => !members.includes(id)).map(([id]) => id));

export type Workout = readonly (readonly [exercise: string, sets: number])[];
export interface Contribution { id: string; name: string; sets: number; level: number; points: number }
export interface MuscleWork {
  id: string;
  main: number;
  assisting: number;
  light: number;
  points: number;
  contributions: Contribution[];
}

/** A named muscle takes precedence over a group. Overlapping groups count once. */
export function expandedWork(muscles: ListedExercise["muscles"]) {
  const resolved = Object.entries(muscles).map(([key, level]) => ({ ids: find(key), level }));
  const here = new Map<string, number>();
  for (const { ids, level } of resolved) {
    if (ids.length > 1) for (const id of ids) here.set(id, Math.max(here.get(id) ?? 0, level));
  }
  for (const { ids, level } of resolved) if (ids.length === 1) here.set(ids[0], level);
  return here;
}

/** The scores are relative drawing weights, independent of load, reps and effort. */
export function summarizeWorkout(done: Workout, byName: (name: string) => ListedExercise | undefined) {
  const rows = new Map<string, MuscleWork>();
  const skipped: string[] = [];
  let totalSets = 0;
  for (const [key, sets] of done) {
    const exercise = byName(key);
    if (!exercise || !(sets > 0) || !Number.isFinite(sets)) {
      skipped.push(key);
      continue;
    }
    totalSets += sets;
    for (const [id, level] of expandedWork(exercise.muscles)) {
      const row = rows.get(id) ?? { id, main: 0, assisting: 0, light: 0, points: 0, contributions: [] as Contribution[] };
      row[level === 1 ? "main" : level === 0.6 ? "assisting" : "light"] += sets;
      const points = (sets * (level * 10)) / 10;
      row.points += points;
      row.contributions.push({ id: exercise.id, name: exercise.name, sets, level, points });
      rows.set(id, row);
    }
  }
  const muscles = [...rows.values()];
  for (const m of muscles) m.points = Number(m.points.toPrecision(14));
  muscles.sort((a, b) => b.points - a.points);
  const max = muscles[0]?.points || 1;
  const highlight: Record<string, number> = Object.fromEntries(muscles.map(m => [m.id, Math.round((m.points / max) * 100) / 100]));
  return { totalSets, muscles: muscles.filter(m => !groupAreas.has(m.id)), highlight, skipped };
}
