/** Leave space for the controls beside a complete spread only on wide displays.
 * Portrait tablets get one full page instead of two half-width pages. */
export function readerLayout(width: number, height: number, ratio: number) {
  const columns = width < 640 || width < height * 0.96 ? 1 : 2;
  const sideControls = columns === 2 && width - (height - 16) * ratio * 2 >= 352;
  return { columns, sideControls };
}

export function readerPageSize(width: number, height: number, ratio: number, columns: number) {
  const gap = width < 640 ? 4 : 8;
  const pageWidth = Math.max(1, Math.floor(Math.min(
    (width - gap * 2) / columns, (height - gap * 2) * ratio
  )));
  return { width: pageWidth, height: Math.ceil(pageWidth / ratio) };
}
