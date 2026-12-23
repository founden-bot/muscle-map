declare module "react-native-svg" {
  import type { ComponentType, ReactNode } from "react";
  type P = ComponentType<Record<string, unknown> & { children?: ReactNode }>;
  const Svg: P;
  export default Svg;
  export const G: P, Path: P, Image: P;
}
