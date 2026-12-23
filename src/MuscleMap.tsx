"use client";
/** The muscle map as a React component. */
import { useMemo, type CSSProperties, type KeyboardEvent } from "react";
import { mirror, paint, BASE, BODY, SHADED, type BodyMap, type PaintOptions, type Shape } from "./core.js";

export interface MuscleMapProps extends PaintOptions {
  /** The view to draw: `front` or `back` of the package, or a map of the kit (deep muscles, body areas). */
  map: BodyMap;
  /** Called with the muscle that was pressed. Makes every muscle a button for the mouse, the finger and the keyboard. */
  onSelect?: (shape: Shape) => void;
  /** The line between two muscles, and its width in units of a body 1000 high. */
  line?: string;
  lineWidth?: number;
  /** Address of the shading picture of this view (in the kit). It lies over the colors and lets presses through. */
  relief?: string;
  /** What a screen reader says for the whole picture. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export function MuscleMap({ map, highlight, max, colors, relief, base = relief ? SHADED.base : BASE, body = relief ? SHADED.body : BODY, onSelect, line = "#ffffff", lineWidth = 0.8, label, className, style }: MuscleMapProps) {
  const shapes = useMemo(() => paint(map, { highlight, max, colors, base, body }), [map, highlight, max, colors, base, body]);
  // One stop for the Tab key; the arrows go from muscle to muscle.
  const step = (from: SVGElement, by: number) => {
    const all = [...(from.ownerSVGElement?.querySelectorAll<SVGElement>("[data-muscle]") ?? [])];
    all[(all.indexOf(from) + by + all.length) % all.length]?.focus();
  };
  const press = (s: Shape) => (onSelect ? {
    role: "button", tabIndex: s === shapes[0] ? 0 : -1, "aria-label": `${s.name}, ${s.side}`, style: { cursor: "pointer", outlineOffset: 2 },
    onClick: () => onSelect(s),
    onKeyDown: (e: KeyboardEvent<SVGElement>) => {
      const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (e.key === "Enter" || e.key === " ") onSelect(s);
      else if (by) step(e.currentTarget, by);
      else return;
      e.preventDefault();
    },
  } : {});
  const half = (mirrored: boolean) => (
    <g transform={mirrored ? mirror(map) : undefined} stroke={relief ? "none" : line} strokeWidth={lineWidth} strokeLinejoin="round">
      {shapes.filter((s) => s.mirrored === mirrored).map((s) => <path key={s.id} d={s.d} fill={s.fill} data-muscle={s.id} data-side={s.side} {...press(s)} />)}
    </g>
  );
  return (
    <svg viewBox={`0 0 ${map.width} ${map.height}`} role={onSelect ? "group" : "img"} aria-label={label ?? `Muscle map, ${map.view}`} className={className} style={style}>
      <path d={map.outline} fill={body} />
      {half(false)}
      {half(true)}
      {relief && <image href={relief} width={map.width} height={map.height} preserveAspectRatio="none" style={{ pointerEvents: "none" }} />}
    </svg>
  );
}
