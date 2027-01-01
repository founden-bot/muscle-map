import assert from "node:assert/strict";
import { test } from "node:test";
import { back, colorAt, find, front, fromBodyHighlighter, groups, muscleMapSvg, paint } from "../dist/index.js";
import { exercise, exercises, findExercises, workout, workoutBreakdown } from "../dist/exercises.js";

const fills = (map, highlight, more) => Object.fromEntries(paint(map, { highlight, ...more }).map((s) => [`${s.id}.${s.side}`, s.fill]));

test("both views have every shape on both sides", () => {
  for (const map of [front, back]) { const s = paint(map); assert.equal(s.length, map.regions.length * 2); assert.ok(map.regions.length > 35); for (const r of map.regions) assert.match(r.d, /^M[\d.]+ [\d.]+c/); }
});
test("the names of the common exercise lists are known", () => {
  for (const n of ["abdominals", "abductors", "adductors", "biceps", "calves", "chest", "forearms", "glutes", "hamstrings", "lats", "lower back", "middle back", "neck", "quadriceps", "shoulders", "traps", "triceps",
    "abs", "delts", "pectorals", "quads", "spine", "upper back", "levator scapulae", "serratus anterior",
    "Anterior deltoid", "Biceps brachii", "Biceps femoris", "Brachialis", "Gastrocnemius", "Gluteus maximus", "Latissimus dorsi", "Obliquus externus abdominis", "Pectoralis major", "Quadriceps femoris", "Rectus abdominis", "Soleus", "Trapezius", "Triceps brachii",
    "deltoids", "forearm", "gluteal", "hamstring", "hands", "head", "feet", "knees", "obliques", "tibialis", "trapezius"]) assert.ok(find(n).length, n);
  assert.deepEqual(find("no such muscle"), []);
});
test("a muscle wins over its group, a side is one side", () => {
  const f = fills(back, { triceps: 0.5, "triceps-long-head": 1, lats: { left: 1 } });
  assert.equal(f["triceps-long-head.left"], colorAt(1)); assert.equal(f["triceps-lateral-head.left"], colorAt(0.5));
  assert.equal(f["latissimus-dorsi.left"], colorAt(1)); assert.notEqual(f["latissimus-dorsi.right"], colorAt(1));
});
test("levels count up to max, and a color is taken as it is", () => {
  const f = fills(front, { chest: 10, abs: "#123456" }, { max: 20 });
  assert.equal(f["mid-chest.right"], colorAt(0.5)); assert.equal(f["upper-abs.left"], "#123456");
});
test("data of a body highlighter carries over", () => {
  const f = fills(front, fromBodyHighlighter([{ slug: "chest", intensity: 1, side: "left" }, { slug: "biceps", intensity: 2 }]));
  assert.equal(f["mid-chest.left"], colorAt(0.5)); assert.notEqual(f["mid-chest.right"], colorAt(0.5)); assert.equal(f["biceps-long-head.right"], colorAt(1));
});
test("the SVG is closed and names its shapes", () => {
  const svg = muscleMapSvg(front, { highlight: { quads: 1 }, width: 300, title: "Squat <1>" });
  assert.match(svg, /^<svg [^>]*width="300"/); assert.match(svg, /id="rectus-femoris-left"/); assert.match(svg, /Squat &lt;1&gt;/); assert.equal((svg.match(/<g/g) ?? []).length, (svg.match(/<\/g>/g) ?? []).length);
});
test("the id of a muscle means that muscle alone", () => { for (const map of [front, back]) for (const r of map.regions) assert.deepEqual(find(r.id).filter((id) => map.regions.some((x) => x.id === id)), [r.id]); });
test("groups hold regions that exist", () => { for (const [g, ids] of Object.entries(groups())) { assert.ok(ids.length, g); for (const id of ids) assert.ok(find(id).includes(id)); } });

test("every exercise has a main muscle, and every muscle in it is known", () => {
  assert.ok(exercises.length > 800); assert.equal(new Set(exercises.map((e) => e.id)).size, exercises.length);
  for (const e of exercises) { assert.ok(Object.values(e.muscles).includes(1), e.id); for (const [k, v] of Object.entries(e.muscles)) { assert.ok(find(k).length, `${e.id}: ${k}`); assert.ok([1, 0.6, 0.3].includes(v), e.id); } }
});
test("an exercise colors at least one muscle on the two views, or says which deep one it is for", () => {
  const seen = new Set([front, back].flatMap((m) => m.regions.map((r) => r.id)));
  const none = exercises.filter((e) => !Object.keys(e.muscles).some((k) => find(k).some((id) => seen.has(id)))); assert.deepEqual(none.map((e) => e.id), []);
});
test("an exercise is found by words in any order and any spelling", () => {
  const first = (t) => findExercises(t)[0]?.name;
  assert.equal(first("barbell squat"), "Barbell Squat"); assert.equal(exercise("barbell_squat")?.name, "Barbell Squat"); assert.equal(exercise("Barbell Squat")?.id, "Barbell_Squat");
  for (const t of ["pull up", "pull-ups", "pullup", "Pullups"]) assert.match(first(t) ?? "", /pull-?ups?/i, t);
  assert.ok(findExercises("press incline").every((e) => /incline/i.test(e.name) && /press/i.test(e.name))); assert.deepEqual(findExercises("  "), []); assert.deepEqual(findExercises("zzz"), []);
});
test("a workout adds up its sets on one scale", () => {
  const w = workout([["Barbell_Squat", 5], ["Leg_Press", 3], ["no such exercise", 9]]);
  assert.equal(Math.max(...Object.values(w)), 1); assert.ok(w["vastus-lateralis"] >= 0.99); assert.ok((w["biceps-long-head"] ?? 0) === 0); assert.deepEqual(workout([]), {});
});

test("the heatmap explains its colors and reports skipped rows", () => {
  const done = [["Seated_Cable_Rows", 3], ["Face Pull", 2], ["no such lift", 4], ["Pushups", Infinity]];
  const result = workoutBreakdown(done);
  assert.equal(result.totalSets, 5);
  assert.deepEqual(result.skipped, ["no such lift", "Pushups"]);
  assert.deepEqual(workout(done), result.highlight);
  const target = result.muscles.find(m => m.id === "rhomboids");
  assert.deepEqual([target.main, target.assisting, target.light, target.points], [3, 2, 0, 4.2]);
  assert.deepEqual(target.contributions.map(e => e.points), [3, 1.2]);
  assert.equal(result.highlight.rhomboids, 0.84);
  assert.deepEqual(workoutBreakdown([]), { totalSets: 0, muscles: [], highlight: {}, skipped: [] });
});
test("no double counting within a set, including overlapping groups", () => {
  for (const e of exercises) {
    const r = workoutBreakdown([[e.id, 2]]);
    assert.ok(r.muscles.length > 0, e.id);
    assert.ok(!r.muscles.some(row => row.id === "chest" || row.id === "lower-back"), e.id);
    assert.ok(r.muscles.every(m => m.contributions.length === 1 && m.main + m.assisting + m.light === 2), e.id);
  }
});
