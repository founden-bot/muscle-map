/** The muscle map for React Native and Expo, on react-native-svg. */
import { useMemo } from "react";
import Svg, { G, Image, Path } from "react-native-svg";
import { BASE, BODY, SHADED, mirror, paint, type BodyMap, type PaintOptions, type Shape } from "./core.js";

export interface MuscleMapProps extends PaintOptions {
  /** The view to draw: `front` or `back` of the package, or a map of the kit (deep muscles, body areas). */
  map: BodyMap;
  /** Width in points. The height follows from the body. */
  width?: number;
  /** Called with the muscle that was pressed. */
  onSelect?: (shape: Shape) => void;
  /** The line between two muscles, and its width in units of a body 1000 high. */
  line?: string;
  lineWidth?: number;
  /** The shading picture of this view (in the kit): `require("./relief/front-muscles.png")` or `{ uri }`. */
  relief?: number | { uri: string } | string;
  label?: string;
}

export function MuscleMap({ map, width = 200, highlight, max, colors, relief, base = relief ? SHADED.base : BASE, body = relief ? SHADED.body : BODY, onSelect, line = "#ffffff", lineWidth = 0.8, label }: MuscleMapProps) {
  const shapes = useMemo(() => paint(map, { highlight, max, colors, base, body }), [map, highlight, max, colors, base, body]);
  const half = (mirrored: boolean) => (
    <G transform={mirrored ? mirror(map) : undefined} stroke={relief ? "none" : line} strokeWidth={lineWidth} strokeLinejoin="round">
      {shapes.filter((s) => s.mirrored === mirrored).map((s) => (
        <Path key={s.id} d={s.d} fill={s.fill} onPress={onSelect ? () => onSelect(s) : undefined} accessible={Boolean(onSelect)} accessibilityLabel={`${s.name}, ${s.side}`} />
      ))}
    </G>
  );
  return (
    <Svg width={width} height={(width * map.height) / map.width} viewBox={`0 0 ${map.width} ${map.height}`} accessibilityLabel={label ?? `Muscle map, ${map.view}`}>
      <Path d={map.outline} fill={body} />
      {half(false)}
      {half(true)}
      {relief ? <Image href={relief as never} x={0} y={0} width={map.width} height={map.height} preserveAspectRatio="none" pointerEvents="none" /> : null}
    </Svg>
  );
}
