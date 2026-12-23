/** The muscle map: which muscle gets which color, free of any framework. */
import { ALIASES, REGIONS } from "./names.js";

export type View = "front" | "back";
export type Side = "left" | "right";
export type Layer = "muscles" | "deep" | "body";

/** One view of the body. `d` is one half of it, the half on the left of the picture; the other half is its mirror image. */
export interface BodyMap { view: View; layer: Layer; width: number; height: number; outline: string; regions: { id: string; d: string }[] }

/** How strongly a muscle is colored, 0 to 1 (or up to `max`), or a color of its own. */
export type Level = number | string;
export type Highlight = Record<string, Level | { left?: Level; right?: Level }>;

export interface PaintOptions {
  highlight?: Highlight;
  /** The level that gets the full color. 1 unless you say otherwise; pass 20 to give sets a week as they are. */
  max?: number;
  /** From the lightest to the full color, two or more. */
  colors?: readonly string[];
  /** A muscle that is not highlighted. */
  base?: string;
  /** The body around the muscles, with the head, the hands and the feet. */
  body?: string;
}

/** One shape, ready to draw. A mirrored one goes in a group with `mirror(map)` as its transform. */
export interface Shape { id: string; name: string; side: Side; d: string; fill: string; mirrored: boolean; level: number }

export const COLORS = ["#f7c3b5", "#e2452f"] as const;
export const BASE = "#cfc6bf";
export const BODY = "#e9e4df";
/** The same two under the shading of the kit, which grays them: a warmer ground. */
export const SHADED = { base: "#cba99d", body: "#e0d9d1" } as const;
/** Drawn in the color of the body: they are not muscles, but they can be colored and pressed like one. */
const PLAIN = new Set(["head", "hands", "feet", "knees", "iliotibial-band", "achilles-tendon"]);

const NAMES = new Map<string, string>(REGIONS.map((r) => [r.id, r.name]));
export const regionName = (id: string): string => NAMES.get(id) ?? id;

const slug = (key: string) => key.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const GROUPS = new Map<string, string[]>();
for (const r of REGIONS) for (const g of r.groups) GROUPS.set(g, [...(GROUPS.get(g) ?? []), r.id]);

/** The groups an app asks for, with the regions in each: { chest: ["upper-chest", "chest", ...], ... }. */
export const groups = (): Record<string, string[]> => Object.fromEntries(GROUPS);

/**
 * The regions a name stands for: a region ("rear-deltoid"), a group ("quadriceps"), or what exercise lists call it ("lats", "Pectoralis
 * major", "gluteal"). Empty when the name is not known.
 */
export function find(key: string): string[] {
  const k = slug(key);
  const own = NAMES.has(k) ? [k] : [];
  const listed = (ALIASES[k] ?? []).flatMap((t) => GROUPS.get(t) ?? [t]);
  return [...new Set([...own, ...(GROUPS.get(k) ?? []), ...listed])];
}

const hex = (c: string): [number, number, number] | null => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  const s = m[1].length === 3 ? [...m[1]].map((x) => x + x).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)) as [number, number, number];
};

/** The color of a level between 0 and 1 on a scale of two or more colors. */
export function colorAt(level: number, colors: readonly string[] = COLORS): string {
  if (colors.length < 2) return colors[0] ?? COLORS[1];
  const at = Math.min(1, Math.max(0, level)) * (colors.length - 1);
  const i = Math.min(colors.length - 2, Math.floor(at));
  const a = hex(colors[i]), b = hex(colors[i + 1]);
  if (!a || !b) return colors[Math.round(at)];
  return `#${a.map((v, k) => Math.round(v + (b[k] - v) * (at - i)).toString(16).padStart(2, "0")).join("")}`;
}

/** Every shape of a view with its color, in drawing order: first the half on the left of the picture, then its mirror image. */
export function paint(map: BodyMap, { highlight = {}, max = 1, colors = COLORS, base = BASE, body = BODY }: PaintOptions = {}): Shape[] {
  const set: Record<Side, Map<string, { level: Level; exact: boolean }>> = { left: new Map(), right: new Map() };
  const here = new Set(map.regions.map((r) => r.id));
  for (const [key, value] of Object.entries(highlight)) {
    const ids = find(key).filter((id) => here.has(id));
    // A muscle named by itself wins over the group it is in, whatever the order.
    const exact = ids.length === 1;
    for (const side of ["left", "right"] as const) {
      const level = typeof value === "object" && value !== null ? value[side] : value;
      if (level === undefined) continue;
      for (const id of ids) {
        const was = set[side].get(id);
        // In two groups at once (the rectus femoris is a quad and a hip flexor), the stronger one shows.
        if (!was || exact || (!was.exact && !(typeof was.level === "number" && typeof level === "number" && was.level > level))) set[side].set(id, { level, exact });
      }
    }
  }
  const quiet = (id: string) => (PLAIN.has(id) || map.layer === "body" ? body : base);
  // Seen from the front, the body's right side is on the left of the picture.
  const near: Side = map.view === "front" ? "right" : "left", far: Side = near === "left" ? "right" : "left";
  return [near, far].flatMap((side) => map.regions.map((r): Shape => {
    const given = set[side].get(r.id)?.level;
    const own = typeof given === "string";
    const level = own ? 1 : max > 0 && typeof given === "number" ? Math.min(1, Math.max(0, given / max)) : 0;
    return { id: r.id, name: regionName(r.id), side, d: r.d, mirrored: side === far, level, fill: own ? given : level > 0 ? colorAt(level, colors) : quiet(r.id) };
  }));
}

/** The transform that puts the second half in its place. */
export const mirror = (map: BodyMap): string => `translate(${map.width} 0) scale(-1 1)`;

export interface SvgOptions extends PaintOptions {
  /** The line between two muscles. */
  line?: string;
  lineWidth?: number;
  /** Address or data URI of the shading picture of this view, laid over the colors. */
  relief?: string;
  /** Width of the picture in pixels; its height follows. */
  width?: number;
  title?: string;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

/** A view as one SVG, for a server, an email picture, a PDF or plain HTML. */
export function muscleMapSvg(map: BodyMap, { line = "#ffffff", lineWidth = 0.8, relief, width, title, base = relief ? SHADED.base : BASE, body = relief ? SHADED.body : BODY, ...rest }: SvgOptions = {}): string {
  const shapes = paint(map, { ...rest, base, body });
  const half = (mirrored: boolean) => shapes.filter((s) => s.mirrored === mirrored).map((s) => `<path id="${s.id}-${s.side}" fill="${esc(s.fill)}" d="${s.d}"/>`).join("");
  const stroke = relief ? "" : ` stroke="${esc(line)}" stroke-width="${lineWidth}" stroke-linejoin="round"`;
  const size = width ? ` width="${width}" height="${Math.round((width * map.height) / map.width)}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${map.width} ${map.height}"${size} role="img"><title>${esc(title ?? `Muscle map, ${map.view}`)}</title><path fill="${esc(body)}" d="${map.outline}"/><g${stroke}>${half(false)}</g><g transform="${mirror(map)}"${stroke}>${half(true)}</g>${relief ? `<image href="${esc(relief)}" width="${map.width}" height="${map.height}" preserveAspectRatio="none"/>` : ""}</svg>`;
}

/** The credit the license of the artwork asks for. Put it once where your app keeps its credits. */
export const CREDIT = "Muscle map: Humanome (humanome.co), from Z-Anatomy and BodyParts3D, CC BY-SA 4.0";

/**
 * The `data` of react-native-body-highlighter or react-muscle-highlighter as a `highlight`: slugs, intensities (1 is the first of its
 * `levels`), sides and own colors.
 */
export function fromBodyHighlighter(data: readonly { slug?: string; intensity?: number; side?: Side; color?: string }[], levels = 2): Highlight {
  const out: Record<string, { left?: Level; right?: Level }> = {};
  for (const part of data) {
    if (!part.slug) continue;
    const level = part.color ?? Math.min(1, Math.max(0, part.intensity ?? 1) / levels);
    out[part.slug] = { ...out[part.slug], ...(part.side === "right" ? {} : { left: level }), ...(part.side === "left" ? {} : { right: level }) };
  }
  return out;
}
