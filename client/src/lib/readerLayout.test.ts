import { expect, it } from "vitest";
import { readerLayout, readerPageSize } from "./readerLayout";

const ratio = 1133 / 1600;

it("fits an uncropped spread beyond the former 1540px container", () => {
  expect(readerLayout(2693, 1420, ratio)).toEqual({ columns: 2, sideControls: true });
  const size = readerPageSize(2693, 1420, ratio, 2);
  expect(size.width * 2).toBeGreaterThan(1900);
  expect(size.height).toBeLessThanOrEqual(1404);
  expect(size.height).toBeGreaterThan(1400);
});

it("keeps the controls below the paper in tight frames", () => {
  expect(readerLayout(688, 387, ratio)).toEqual({ columns: 2, sideControls: false });
  expect(readerLayout(1024, 768, ratio).sideControls).toBe(false);
  expect(readerPageSize(688, 347, ratio, 2).height).toBeLessThanOrEqual(331);
});

it("fills the width of phones and portrait tablets with one page", () => {
  for (const width of [320, 390, 768, 1024]) {
    const height = width * 1.6;
    expect(readerLayout(width, height, ratio)).toEqual({ columns: 1, sideControls: false });
    expect(readerPageSize(width, height, ratio, 1).width).toBeGreaterThanOrEqual(width - 16);
  }
});

it("chooses the same side controls before and after the first page loads", () => {
  // The incoming page may still have no intrinsic size when #leer starts scrolling.
  expect(readerLayout(1910, 1022, ratio).sideControls).toBe(true);
  expect(readerLayout(2683, 1426, ratio).sideControls).toBe(true);
  expect(readerLayout(1430, 842, ratio).sideControls).toBe(false);
});
