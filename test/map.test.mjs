import assert from "node:assert/strict";
import { test } from "node:test";
import { back, colorAt, find, front, fromBodyHighlighter, groups, muscleMapSvg, paint } from "../dist/index.js";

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
