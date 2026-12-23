// What the npm package answers, kept as the test of the Swift one: both must say the same.   node swift/answers.mjs   (after a build)
import fs from "node:fs";
import { back, find, front, groups, paint, regionName } from "../dist/index.js";
import { exercises, findExercises, workout } from "../dist/exercises.js";

const { regions, also } = JSON.parse(fs.readFileSync(new URL("./Sources/MuscleMapUI/Resources/muscle-map-names.json", import.meta.url), "utf8"));
const names = [...regions.map((r) => r.id), ...Object.keys(groups()), ...Object.keys(also), "Pectoralis major", "  Middle Back ", "Lats!", "nonsense", ""];
const texts = ["squat", "incline press", "pull up", "Pull-Ups", "db curl", "ohp", "skull crushers", "rdl", "face pull", "bench", "cable row", "farmer's carry", "calf", "hip thrust", "lateral raise", "stretch", "bb row", "hamstring curl", "zzz", ""];
const colored = (map, highlight, max) => Object.fromEntries(paint(map, { highlight, max }).filter((s) => s.level > 0).map((s) => [`${s.id} ${s.side}`, Math.round(s.level * 1000) / 1000]));
const highlights = [{ chest: 1, triceps: 0.6 }, { quads: 0.5, "rectus-femoris": 1 }, { "hip-flexors": 0.3, quadriceps: 0.8 }, { calves: { left: 1 }, lats: 0.4 }, { "upper-back": 0.7, "latissimus-dorsi": 0.2 }];
const sessions = [[["Barbell_Deadlift", 5], ["Pullups", 4], ["Face_Pull", 3]], [["Barbell_Squat", 5], ["Leg_Press", 3]], [["Barbell_Bench_Press_-_Medium_Grip", 3], ["Side_Lateral_Raise", 4], ["nothing", 2]]];
fs.writeFileSync(new URL("./Tests/MuscleMapUITests/answers.json", import.meta.url), `${JSON.stringify({
  find: names.map((name) => ({ name, ids: find(name) })),
  search: texts.map((text) => ({ text, ids: findExercises(text).map((e) => e.id) })),
  paint: highlights.map((highlight) => ({ highlight: Object.entries(highlight).map(([key, v]) => ({ key, left: typeof v === "number" ? v : v.left ?? null, right: typeof v === "number" ? v : v.right ?? null })), front: colored(front, highlight, 1), back: colored(back, highlight, 1) })),
  ids: exercises.map((e) => e.id),
  exercises: exercises.filter((_, i) => i % 6 === 0).map((e) => ({ id: e.id, front: colored(front, e.muscles, 1), back: colored(back, e.muscles, 1) })),
  workout: sessions.map((done) => ({ done: done.map(([name, sets]) => ({ name, sets })), levels: workout(done) })),
  names: { "rear-deltoid": regionName("rear-deltoid") },
})}\n`);
