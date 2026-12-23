/** How a row of the exercise list reads, and how an exercise is found by name. */
export interface ListedExercise {
  /** The id it has in free-exercise-db: "Barbell_Squat". */
  id: string;
  name: string;
  category: string;
  /** "barbell", "cable", "body only"...; null when the source does not say. */
  equipment: string | null;
  /** 1 does the main work (or is stretched), 0.6 helps, 0.3 works lightly. Ready to be a `highlight`. */
  muscles: Readonly<Record<string, number>>;
}
/** id, name, category, equipment, muscles as "quadriceps gluteus-maximus adductors:0.6". */
export type ExerciseRow = readonly [string, string, string, string | null, string];

export const readRows = (rows: readonly ExerciseRow[]): ListedExercise[] =>
  rows.map(([id, name, category, equipment, muscles]) => ({ id, name, category, equipment, muscles: Object.fromEntries(muscles.split(" ").map((m) => { const [k, v] = m.split(":"); return [k, v ? Number(v) : 1]; })) }));

/** Two spellings of one thing: "Pull-Ups", "pullup" and "pull up" are the same word. */
const words = (s: string) => s.toLowerCase().replace(/[’']/g, "").replace(/\b(pull|push|sit|chin|step|press|get|kick)[\s-]*(up|down|back)s?\b/g, "$1$2").replace(/\bdb\b/g, "dumbbell").replace(/\bbb\b/g, "barbell").replace(/\bkb\b/g, "kettlebell").replace(/\brdl\b/g, "romanian deadlift").split(/[^a-z0-9]+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/(?<=[^s])s$/, "") : w));

/** What people call an exercise that the list has under another name. The Swift package reads the same pairs. */
export const ALSO: readonly (readonly [string, string])[] = [
  ["overhead press", "shoulder press"], ["overhead press", "military press"], ["ohp", "shoulder press"], ["pec deck", "butterfly"], ["back squat", "barbell squat"], ["bulgarian split squat", "split squat"],
  ["hamstring curl", "leg curl"], ["chest fly", "flyes"], ["pec fly", "flyes"], ["skull crusher", "skullcrusher"], ["skull crusher", "lying triceps"], ["hip abduction", "thigh abductor"], ["hip adduction", "thigh adductor"],
  ["tricep dip", "dips triceps"], ["farmer carry", "farmers walk"], ["ab wheel", "ab roller"], ["nordic curl", "floor glute ham raise"], ["t bar row", "lying t bar row"], ["hip bridge", "glute bridge"], ["back extension", "hyperextensions"],
];

/** The exercises whose name holds every word of the text, in any order, the closest name first. */
export function findIn(list: readonly ListedExercise[], text: string, most = 24): ListedExercise[] {
  const asked = words(text), whole = asked.join(" ");
  const first = named(list, asked);
  const more = ALSO.flatMap(([said, listed]) => { const s = words(said).join(" "); return whole.includes(s) ? named(list, words(whole.replace(s, listed))) : []; });
  return [...new Set([...first, ...more])].slice(0, most);
}

function named(list: readonly ListedExercise[], asked: readonly string[]): ListedExercise[] {
  if (!asked.length) return [];
  const found: { e: ListedExercise; far: number }[] = [];
  for (const e of list) {
    const own = words(e.name);
    let far = 0;
    for (const w of asked) {
      const at = own.findIndex((o) => o.startsWith(w));
      if (at < 0) { far = -1; break; }
      far += own[at] === w ? 0 : 1;
    }
    if (far < 0) continue;
    // What is left of the name after the words asked for: "Barbell Squat" is closer to "squat" than "Sit Squats" with a longer tail.
    found.push({ e, far: far + (own.length - asked.length) * 2 + (e.category === "stretching" ? 3 : 0) });
  }
  return found.sort((a, b) => a.far - b.far || a.e.name.localeCompare(b.e.name)).map((f) => f.e);
}
