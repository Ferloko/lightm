export type Point = { x: number; y: number };
export type View = Point & { scale: number };
export const fitted: View = { x: 0, y: 0, scale: 1 };
export const maxZoom = 4;

type Bounds = { width: number; height: number; bookWidth: number; bookHeight: number };

/** Coordinates are relative to the centre of the reader. Keep the same point
 * on the paper under the cursor (or the moving midpoint of a pinch). */
export function moveView(view: View, scale: number, box: Bounds, from: Point = fitted, to: Point = from): View {
  scale = Math.max(1, Math.min(maxZoom, scale));
  if (scale === 1) return fitted;
  const factor = scale / view.scale;
  const limit = (value: number, overflow: number) => {
    const edge = Math.max(0, overflow / 2);
    return Math.min(edge, Math.max(-edge, value));
  };
  return {
    scale,
    x: limit(to.x - (from.x - view.x) * factor, box.bookWidth * scale - box.width),
    y: limit(to.y - (from.y - view.y) * factor, box.bookHeight * scale - box.height),
  };
}
