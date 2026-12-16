import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { fitted, moveView, type Point } from "@/lib/readerZoom";

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function useReaderZoom(
  frameRef: RefObject<HTMLDivElement | null>,
  stageRef: RefObject<HTMLDivElement | null>,
  singleCover: boolean,
  turn: (direction: number) => void,
) {
  const viewRef = useRef(fitted);
  const [view, setView] = useState(fitted);
  const [smooth, setSmooth] = useState(false);

  const move = useCallback((scale: number, from?: Point, to?: Point, animate = false) => {
    const frame = frameRef.current, stage = stageRef.current;
    if (!stage || !frame) return;
    const next = moveView(viewRef.current, scale, {
      width: frame.clientWidth, height: frame.clientHeight,
      bookWidth: stage.offsetWidth / (singleCover ? 2 : 1), bookHeight: stage.offsetHeight,
    }, from, to);
    viewRef.current = next;
    setSmooth(animate);
    setView(next);
  }, [frameRef, stageRef, singleCover]);

  const zoom = useCallback((step: number) => {
    const scale = step ? Math.round((viewRef.current.scale + step) * 100) / 100 : 1;
    move(scale, undefined, undefined, true);
  }, [move]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const pointers = new Map<number, Point>();
    let start: Point | null = null;
    let lastTap: Point | null = null;
    let tapTimer: number | undefined;
    const cancelTap = () => {
      clearTimeout(tapTimer);
      lastTap = null;
    };
    const point = (event: MouseEvent) => {
      const rect = frame.getBoundingClientRect();
      return { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || pointers.size >= 2) return;
      frame.focus({ preventScroll: true });
      frame.setPointerCapture(event.pointerId);
      const position = point(event);
      pointers.set(event.pointerId, position);
      start = pointers.size === 1 ? position : null;
      if (!start) cancelTap();
    };
    const drag = (event: PointerEvent) => {
      const prev = pointers.get(event.pointerId);
      if (!prev) return;
      const next = point(event);
      pointers.set(event.pointerId, next);
      const scale = viewRef.current.scale;
      if (pointers.size === 2) {
        const other = [...pointers.values()].find(p => p !== next)!;
        const ratio = distance(next, other) / Math.max(1, distance(prev, other));
        move(scale * ratio, midpoint(prev, other), midpoint(next, other));
      } else if (scale > 1) {
        move(scale, prev, next);
      }
    };
    const up = (event: PointerEvent) => {
      if (!pointers.delete(event.pointerId)) return;
      if (event.type !== "pointerup" || !start) {
        start = null;
        cancelTap();
        return;
      }
      const end = point(event);
      const dx = end.x - start.x, dy = end.y - start.y;
      const scale = viewRef.current.scale;
      if (distance(start, end) < 9) {
        // Give double taps priority over a single click to turn the page.
        const double = lastTap && distance(lastTap, end) < 32;
        cancelTap();
        if (double) move(scale > 1 ? 1 : 2, end, end, true);
        else {
          lastTap = end;
          tapTimer = window.setTimeout(() => {
            lastTap = null;
            if (scale === 1 && viewRef.current.scale === 1) turn(end.x < 0 ? -1 : 1);
          }, 290);
        }
      } else if (scale === 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        turn(dx < 0 ? 1 : -1);
      }
      start = null;
    };
    const wheel = (event: WheelEvent) => {
      const scale = viewRef.current.scale;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? frame.clientHeight : 1;
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        move(scale * Math.exp(-event.deltaY * unit * 0.003), point(event));
      } else if (scale > 1) {
        const before = viewRef.current;
        move(scale, fitted, { x: -event.deltaX * unit, y: -event.deltaY * unit });
        if (before.y !== viewRef.current.y || before.x !== viewRef.current.x) event.preventDefault();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement) return;
      cancelTap();
      switch (event.key) {
        case "+": case "=": zoom(0.25); break;
        case "-": zoom(-0.25); break;
        case "Escape": case "0": zoom(0); break;
        case "ArrowLeft": turn(-1); break;
        case "ArrowRight": turn(1); break;
        default: return;
      }
      event.preventDefault();
    };
    const root = frame.parentElement!;
    root.addEventListener("keydown", onKey);
    frame.addEventListener("pointerdown", down);
    frame.addEventListener("pointermove", drag);
    frame.addEventListener("pointerup", up);
    frame.addEventListener("pointercancel", up);
    frame.addEventListener("wheel", wheel, { passive: false });
    const observer = new ResizeObserver(() => move(viewRef.current.scale));
    observer.observe(frame);
    if (stageRef.current) observer.observe(stageRef.current);
    return () => {
      cancelTap();
      observer.disconnect();
      root.removeEventListener("keydown", onKey);
      frame.removeEventListener("pointerdown", down);
      frame.removeEventListener("pointermove", drag);
      frame.removeEventListener("pointerup", up);
      frame.removeEventListener("pointercancel", up);
      frame.removeEventListener("wheel", wheel);
    };
  }, [frameRef, stageRef, turn, move, zoom]);

  const fitWidth = () => {
    const frame = frameRef.current, stage = stageRef.current;
    if (!frame || !stage) return;
    const scale = frame.clientWidth / (stage.offsetWidth / (singleCover ? 2 : 1));
    // Centre horizontally and start at the top of the page, even after a pan.
    move(scale, viewRef.current, { x: 0, y: stage.offsetHeight * scale / 2 }, true);
  };

  return { view, smooth, zoom, fitWidth };
}
