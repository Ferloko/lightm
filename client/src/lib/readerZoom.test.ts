import { expect, it } from "vitest";
import { fitted, moveView } from "./readerZoom";

const box = { width: 800, height: 600, bookWidth: 760, bookHeight: 560 };

it("keeps the selected detail under the cursor across zoom steps", () => {
  const point = { x: 120, y: -90 };
  const view = moveView(fitted, 2, box, point);
  expect(view).toEqual({ scale: 2, x: -120, y: 90 });
  expect(moveView(view, 3, box, point)).toEqual({ scale: 3, x: -240, y: 180 });
});

it("pans and zooms simultaneously as the two fingers move", () => {
  expect(moveView(fitted, 2, box, { x: 10, y: 30 }, { x: 50, y: 70 }))
    .toEqual({ scale: 2, x: 30, y: 10 });
});

it("bounds dragging to the paper and centres a narrow cover", () => {
  const view = { x: 0, y: 0, scale: 2 };
  const drag = { x: 900, y: -700 };
  expect(moveView(view, 2, box, fitted, drag)).toEqual({ scale: 2, x: 360, y: -260 });
  expect(moveView(view, 2, { ...box, bookWidth: 380 }, fitted, drag).x).toBe(0);
});

it("caps magnification and fully restores the fitted view", () => {
  const view = moveView(fitted, 6, box, { x: 100, y: 100 });
  expect(view.scale).toBe(4);
  expect(moveView(view, 0.6, box)).toEqual(fitted);
});
