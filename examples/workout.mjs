// Run with node examples/workout.mjs in the built repository, or in your project after npm install muscle-map.
import { writeFileSync } from "node:fs";
import { front, back, muscleMapSvg, CREDIT, regionName } from "muscle-map";
import { workoutBreakdown } from "muscle-map/exercises";

const sets = [["Seated_Cable_Rows", 3], ["Face_Pull", 2]];
const { muscles, highlight, skipped } = workoutBreakdown(sets);
if (skipped.length) throw Error(skipped.join(", "));

for (const map of [front, back]) {
  writeFileSync(map.view + ".svg", muscleMapSvg(map, { highlight, width: 400 }));
}
writeFileSync("workout.json", JSON.stringify({ muscles, CREDIT }, null, 2));
for (const row of muscles) {
  console.log(regionName(row.id), row.points, row.contributions.map(c => c.name + " " + c.sets + " × " + c.level).join(" + "));
}
console.log(CREDIT);
