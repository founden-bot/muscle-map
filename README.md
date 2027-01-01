# muscle-map

An accurate muscle map for fitness and health apps: the front and back of a real 3D human body as SVG, with every muscle its own shape.
For React, React Native (Expo), SwiftUI, plain HTML, or an SVG string on your server.

![Muscle maps of a bench press and a deadlift, front and back](https://raw.githubusercontent.com/founden-bot/muscle-map/main/images/flat.jpg)

- **Real anatomy.** Every shape is the outline of that muscle on the 3D body of the Z-Anatomy atlas. Nothing is drawn by hand.
- **Fifty muscles by name**, from `rear-deltoid` to `soleus`, in 24 groups such as `chest`, `quadriceps` and `calves`.
- **Knows the names your data uses**: `quads`, `lats`, `middle back`, `Pectoralis major`, `gluteal`.
- **Knows the exercises**: 897 of them with the muscles each one works, ready to draw.
- **Any strength, any color, left and right apart.** Give it sets a week, a percentage or your own colors.
- **Every muscle can be pressed**, with the mouse, a finger or the keyboard.
- **No dependencies**, no fonts, no pictures to host. TypeScript types included.

[Build a workout heatmap](https://humanome.co/muscle-map/workout?utm_source=muscle-map&utm_medium=readme&utm_campaign=workout) from your own set counts. Tap a muscle to see which lifts contributed and copy the code.

[Try it in the browser](https://humanome.co/muscle-map): press muscles and copy the code that draws them.

## Install

```sh
npm install muscle-map
```

For React Native or Expo, add react-native-svg:

```sh
npx expo install muscle-map react-native-svg
```

## React

```jsx
import { front, back } from "muscle-map";
import { MuscleMap } from "muscle-map/react";

const worked = { chest: 1, triceps: 0.6, "front-deltoid": 0.6 };

<MuscleMap map={front} highlight={worked} onSelect={(muscle) => console.log(muscle.name, muscle.side)} />
<MuscleMap map={back} highlight={worked} />
```

It fills the width you give it. It renders on the server too.

## React Native and Expo

```jsx
import { front } from "muscle-map";
import { MuscleMap } from "muscle-map/react-native";

<MuscleMap map={front} width={220} highlight={{ quads: 1, calves: 0.4 }} onSelect={(muscle) => open(muscle.id)} />
```

[Run it in Expo Snack](https://snack.expo.dev/?name=Muscle%20map&platform=web&dependencies=muscle-map%2Freact-native%401.1.0%2Cmuscle-map%2Fexercises%401.1.0%2Cmuscle-map%401.1.0%2Creact-native-svg%4015.15.3&sourceUrl=https%3A%2F%2Fraw.githubusercontent.com%2Ffounden-bot%2Fmuscle-map%2Fmain%2Fexample%2FApp.js), or read [the example](https://github.com/founden-bot/muscle-map/blob/main/example/App.js).

## SwiftUI

In Xcode, choose File, Add Package Dependencies, and paste `https://github.com/founden-bot/muscle-map`. In a `Package.swift`:

```swift
.package(url: "https://github.com/founden-bot/muscle-map", from: "1.3.0")   // product: MuscleMapUI
```

```swift
import MuscleMapUI

MuscleMap(.front, highlight: ["quads": 1, "calves": 0.4]) { muscle in
    print(muscle.name, muscle.side)
}
.frame(width: 220)

// Sets a week, one side, a color of its own, your own scale.
MuscleMap(.back, highlight: ["lats": 12, "calves": .left(6), "glutes": .color(.purple)], max: 20, colors: [.mint, .teal])

// Exercises and whole workouts.
MuscleMap(.front, highlight: Exercises.named("Side Lateral Raise")!.muscles)
MuscleMap(.back, highlight: Exercises.workout([("Barbell_Deadlift", 5), ("Pullups", 4)]))
Exercises.search("incline press")

let result = Exercises.workoutBreakdown([("Seated_Cable_Rows", 3), ("Face Pull", 2)])
MuscleMap(.back, highlight: result.highlight) { muscle in
    print(result.muscles.first { $0.id == muscle.id }?.contributions ?? [])
}
```

iOS 15, macOS 12, watchOS 8 and tvOS 15 or later, also in widgets. Every muscle takes its own taps and is a button for VoiceOver, and a list the
map sits in still scrolls. In UIKit, put it in a `UIHostingController`. For a picture, hand it to `ImageRenderer` (iOS 16).

## Exercises

897 exercises with the muscles they work: 1 does the main work, 0.6 helps, 0.3 works lightly. A lateral raise colors the side deltoid, not
the whole shoulder; an incline press the upper chest.

```jsx
import { exercise, findExercises, workout } from "muscle-map/exercises";

<MuscleMap map={front} highlight={exercise("Side Lateral Raise").muscles} />

findExercises("incline press"); // [{ id, name, category, equipment, muscles }, ...]

// A whole session on one scale: exercise and sets.
<MuscleMap map={back} highlight={workout([["Barbell_Deadlift", 5], ["Pullups", 4], ["Face_Pull", 3]])} />
```

The ids and names are those of [free-exercise-db](https://github.com/yuhonas/free-exercise-db), so its pictures and instructions fit. Its 17
broad muscle groups are not used: every exercise was graded again for this map from its instructions, with the help of AI, and compared with
the original. It is general teaching, and grip, stance and range shift it: copy an entry and change it where you know better, or
[tell us](https://github.com/founden-bot/muscle-map/issues). The list is an import of its own (about 20 kB gzipped), so a map without it stays small.

## Explain a workout heatmap

Use `workoutBreakdown` to show the sets behind each color. The `highlight` field is the same one you get from `workout`.

```js
import { workoutBreakdown } from "muscle-map/exercises";

const result = workoutBreakdown([["Seated_Cable_Rows", 3], ["Face_Pull", 2]]);
const row = result.muscles.find(m => m.id === "rhomboids");
console.log(row.main, row.assisting, row.points); // 3, 2, 4.2
console.log(row.contributions); // Exercise, set count, weight and points for each lift
```

Each set adds 1 point for a main muscle, 0.6 for an assisting muscle or 0.3 for light work. Here the rows add 3 points and the face pulls add 1.2.
Each color is measured against the highest score across both layers. The scores are drawing weights and exclude effort, reps and load.
`result.totalSets` counts each accepted set once. Check `result.skipped` for exercise names the library could not resolve and non-positive or non-finite set counts.

[Run the Node.js example](https://github.com/founden-bot/muscle-map/blob/main/examples/workout.mjs) to produce front and back SVGs and a JSON breakdown.
[Try your own lifts](https://humanome.co/muscle-map/workout?utm_source=muscle-map&utm_medium=readme&utm_campaign=workout#sets=Seated_Cable_Rows:3,Face_Pull:2) and switch to Deep to see the rhomboids.

## HTML

```html
<script src="https://cdn.jsdelivr.net/npm/muscle-map@1"></script>

<muscle-map view="back" highlight="lats, biceps:0.6" pressable></muscle-map>
<script>
  document.querySelector("muscle-map").addEventListener("muscle-select", (e) => console.log(e.detail.name));
</script>
```

With a bundler: `import "muscle-map/element"`.

## An SVG string

For a server, an email picture or a PDF:

```js
import { back, muscleMapSvg } from "muscle-map";

const svg = muscleMapSvg(back, { highlight: { hamstrings: 1, glutes: 0.8 }, width: 400 });
```

## A picture from an address

For Notion, a spreadsheet, a no-code app or an email, a web address gives the finished picture, with the credit under it:

```
https://humanome.co/muscle-map/picture/Barbell_Squat.png
https://humanome.co/muscle-map/picture/chest,triceps:0.6,front-deltoid:0.6.png?view=front&color=blue&width=600
```

## Coloring

```jsx
// Sets a week: 20 gets the full color.
<MuscleMap map={front} highlight={{ chest: 12, biceps: 8, quads: 20 }} max={20} />

// One side.
<MuscleMap map={back} highlight={{ calves: { left: 1 } }} />

// Your own scale, or a color for one muscle.
<MuscleMap map={front} highlight={{ abs: 0.5, obliques: "#7c3aed" }} colors={["#dbeafe", "#1d4ed8"]} />
```

| Option | What it does |
| --- | --- |
| `highlight` | Muscles or groups with a number, a color, or `{ left, right }` |
| `max` | The number that gets the full color. 1 unless you say otherwise |
| `colors` | From the lightest to the full color, two or more hex colors |
| `base`, `body` | A muscle at rest, and the body around the muscles |
| `line`, `lineWidth` | The line between two muscles |
| `onSelect` | Called with `{ id, name, side }` of the muscle that was pressed |
| `label` | What a screen reader says for the whole picture |

A muscle named by itself wins over its group, and in two groups at once the stronger one shows. Left and right are the body's own.

## Names

`find("lats")` gives the muscles a name stands for, `groups()` every group with its muscles, and `regionName("rear-deltoid")` the name to
show. The names used by free-exercise-db, ExerciseDB, wger and react-native-body-highlighter are known.
[Every muscle and its name](https://humanome.co/muscle-map#names).

## Coming from react-native-body-highlighter

```jsx
import { fromBodyHighlighter } from "muscle-map";

const data = [{ slug: "chest", intensity: 1, side: "left" }, { slug: "biceps", intensity: 2 }];

<MuscleMap map={front} highlight={fromBodyHighlighter(data)} />
```

## Draw it yourself

![Muscles that were not trained lately, outlined in yellow](https://raw.githubusercontent.com/founden-bot/muscle-map/main/images/neglected.png)

For an outline, a pattern, a gradient or your own way of pressing, take the shapes. `regions` is one half of the body; the other half is its
mirror image.

```jsx
import { back, find, mirror } from "muscle-map";
import Svg, { G, Path } from "react-native-svg"; // or plain <svg>, <g> and <path>

const neglected = new Set(["hamstrings", "calves"].flatMap(find));
const half = back.regions.map(({ id, d }) => (
  <Path key={id} d={d} fill="#5b5b63" stroke={neglected.has(id) ? "#ffc24b" : "#111113"} strokeWidth={neglected.has(id) ? 4 : 1.5}
    strokeDasharray={neglected.has(id) ? "9 9" : undefined} />
));

<Svg width={200} height={500} viewBox={`0 0 ${back.width} ${back.height}`}>
  <Path d={back.outline} fill="#17171a" />
  <G>{half}</G>
  <G transform={mirror(back)}>{half}</G>
</Svg>
```

## The kit for offline workouts, realistic shading and 3D

The $79 kit includes a self-contained web component. Pass the same exercise pairs to `<workout-muscles>` and listen for `muscle-select` to get the score and contributing lifts. The kit also includes an editable HTML page you can send to a client. Both run offline.
[Preview the interactive layers on your workout](https://humanome.co/muscle-map/workout?utm_source=muscle-map&utm_medium=readme&utm_campaign=workout#workout-kit).

![Realistic muscle maps with the working muscles in red](https://raw.githubusercontent.com/founden-bot/muscle-map/main/images/muscle-map.jpg)

[The muscle map kit](https://humanome.co/muscle-map#kit) adds what lies beyond the flat map, under the same names: realistic shading, the
deep muscles (rotator cuff, hip flexors, deep core), areas of the skin for a pain chart, the body in 3D for three.js, and SVG files for
Figma, Flutter and Android. It works with the npm package and the Swift package. One payment for all the apps you make.

```jsx
<MuscleMap map={front} highlight={worked} relief="/relief/front-muscles.png" />
```

No code needed? [Every exercise as a ready picture](https://humanome.co/muscle-map#pictures), realistic PNG and SVG, for training plans and courses.

## A body to turn, press and mark

For a whole body in 3D there is [human-body-3d](https://www.npmjs.com/package/human-body-3d): 1,838 named muscles, bones, organs, vessels and nerves to
show and press, and a pain map people mark themselves. React, React Native, an HTML tag and plain JavaScript, free with our name on it.

## Good to know

- It is one adult male body. There is no female version.
- Two flat tendons, over the abs and over the lower back, are left out so that the muscles under them can be seen.
- The exercise list is information for training, not medical advice.

## License

The code is under the [MIT license](LICENSE). The artwork (the shapes in `front` and `back`) is under
[CC BY-SA 4.0](ARTWORK.md), because the 3D body it is drawn from is. You may use it in free and paid apps. Put this line where your
app keeps its credits (it is exported as `CREDIT`):

> Muscle map: Humanome (humanome.co), from Z-Anatomy and BodyParts3D, CC BY-SA 4.0

Your app and its code stay yours. If you redraw the artwork and pass it on, the new artwork stays under the same license.

Questions, or a muscle you miss: open an issue, or write to hello@humanome.co.
