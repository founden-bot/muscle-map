import { summarizeWorkout, type Workout } from "./workout-breakdown.js";
export type { Contribution, MuscleWork, Workout } from "./workout-breakdown.js";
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
  return workoutBreakdown(done).highlight;
}

/** Where every color comes from, with counts, exercises, relative weights and any skipped inputs. */
export function workoutBreakdown(done: Workout) {
  return summarizeWorkout(done, exercise);
}
