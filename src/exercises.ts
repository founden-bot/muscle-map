import { find as regionsOf } from "./core.js";
import { findIn, readRows, type ListedExercise } from "./exercise-list.js";
import { rows } from "./exercise-rows.js";

export type { ListedExercise as Exercise } from "./exercise-list.js";

/** Every exercise with the muscles it works, by name. `muscles` is ready to be the `highlight` of a map. */
export const exercises: readonly ListedExercise[] = readRows(rows);

const byId = new Map(exercises.flatMap((e) => [[e.id.toLowerCase(), e], [e.name.toLowerCase(), e]] as const));

/** One exercise by its id in free-exercise-db ("Barbell_Squat") or by its exact name ("Barbell Squat"). */
export const exercise = (idOrName: string): ListedExercise | undefined => byId.get(idOrName.trim().toLowerCase());

/** The exercises whose name holds every word of the text, the closest first: findExercises("incline press"). */
export const findExercises = (text: string, most = 24): ListedExercise[] => findIn(exercises, text, most);

/**
 * The muscles of a whole workout on one scale: each set counts for a muscle as much as the exercise works it, and the hardest worked
 * muscle gets 1. workout([["Barbell_Squat", 5], ["Leg_Press", 3]]) is the `highlight` of that session.
 */
export function workout(done: readonly (readonly [idOrName: string, sets: number])[]): Record<string, number> {
  const sum = new Map<string, number>();
  for (const [name, sets] of done) {
    const e = exercise(name);
    if (!e || !(sets > 0)) continue;
    // As on the map: a muscle named by itself has its own level, whatever the group it is in; in two groups the stronger one holds.
    const here = new Map<string, number>(), own = Object.entries(e.muscles).map(([key, level]) => ({ ids: regionsOf(key), level }));
    for (const { ids, level } of own) if (ids.length > 1) for (const id of ids) here.set(id, Math.max(here.get(id) ?? 0, level));
    for (const { ids, level } of own) if (ids.length === 1) here.set(ids[0], level);
    for (const [id, level] of here) sum.set(id, (sum.get(id) ?? 0) + level * sets);
  }
  const top = Math.max(0, ...sum.values());
  return Object.fromEntries([...sum].sort((a, b) => b[1] - a[1]).map(([id, v]) => [id, Math.round((v / top) * 100) / 100]));
}
