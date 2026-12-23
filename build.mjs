// Builds dist/ from src/: one ESM and one CommonJS file per entry, the types, and one file for a <script> tag.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { build } from "esbuild";

const entryPoints = { index: "src/index.ts", react: "src/react.ts", native: "src/native.tsx", element: "src/element.ts", exercises: "src/exercises.ts" };
const shared = { entryPoints, bundle: true, outdir: "dist", external: ["react", "react/jsx-runtime", "react-native-svg"], jsx: "automatic", target: "es2020", logLevel: "warning" };
await build({ ...shared, format: "esm", splitting: true, chunkNames: "chunk-[hash]" });
await build({ ...shared, format: "cjs", outExtension: { ".js": ".cjs" } });
await build({ entryPoints: ["src/element.ts"], bundle: true, minify: true, format: "iife", target: "es2020", outfile: "dist/muscle-map.min.js", logLevel: "warning" });
// A Next.js server component may import the React version as it is.
for (const f of ["dist/react.js", "dist/react.cjs"]) fs.writeFileSync(f, `"use client";\n${fs.readFileSync(f, "utf8")}`);
execFileSync("npx", ["tsc", "-p", "tsconfig.json"], { stdio: "inherit" });
// Metro before React Native 0.79, Jest and older bundlers do not read "exports": for them each entry is a folder of its own too.
for (const [folder, file] of [["react", "react"], ["react-native", "native"], ["element", "element"], ["exercises", "exercises"]]) {
  fs.mkdirSync(folder, { recursive: true });
  const at = (ext) => `../dist/${file}${ext}`;
  fs.writeFileSync(`${folder}/package.json`, `${JSON.stringify({ main: at(folder === "react-native" ? ".js" : ".cjs"), module: at(".js"), types: at(".d.ts"), ...(folder === "element" && { sideEffects: true }) }, null, 2)}\n`);
}
