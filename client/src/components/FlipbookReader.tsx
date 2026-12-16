import { useReaderZoom } from "./useReaderZoom";
import "./flipbook.css";
import { readerLayout, readerPageSize } from "@/lib/readerLayout";
import { maxZoom } from "@/lib/readerZoom";
import { spread, useReading } from "@/lib/audience";
import { ArrowLeft, ArrowRight, Maximize2, Minimize2, Minus, MoveHorizontal, Plus } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { PageFlip } from "page-flip";
import type { Flipbook } from "@/lib/flipbook";

/**
 * Lector con paso de página para las ediciones que tienen lector propio.
 * page-flip mueve los nodos del DOM, así que las páginas se crean fuera de React.
 */
export default function FlipbookReader({ flipbook, title, volume, toolbar }: { toolbar?: ReactNode; volume?: string; flipbook: Flipbook; title: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<PageFlip | null>(null);
  const [index, setIndex] = useState(0);
  const [portrait, setPortrait] = useState(false);
  const [failed, setFailed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const total = flipbook.pages.length;
  const [ready, setReady] = useState(false);
  useReading(ready && !failed ? volume : undefined, frameRef, index, total, portrait);
  const ratio = flipbook.width && flipbook.height ? flipbook.width / flipbook.height : 0.707;

  const pages = spread(index, total, portrait);
  const singleCover = !portrait && pages.length === 1;
  const [turning, setTurning] = useState(false);
  const turn = useCallback((direction: number) => {
    const flip = flipRef.current;
    if (!flip || flip.getState() !== "read") return;
    const first = flip.getCurrentPageIndex();
    const count = spread(first, total, flip.getOrientation() === "portrait").length;
    const next = direction > 0 ? first + count : first - 1;
    if (next < 0 || next >= total) return;
    frameRef.current?.focus({ preventScroll: true });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) flip.turnToPage(next);
    else if (direction > 0) flip.flipNext();
    else flip.flipPrev();
  }, [total]);
  const { view, smooth, zoom, fitWidth } = useReaderZoom(frameRef, stageRef, singleCover, turn);
  useEffect(() => {
    if (turning || window.matchMedia("(prefers-reduced-motion: reduce)").matches) zoom(0);
  }, [turning, index, zoom]);

  const [seekPage, setSeekPage] = useState<number | null>(null);
  const seeking = useRef(false);
  const jump = (page: number) => {
    if (turning || !ready) return;
    zoom(0);
    flipRef.current?.turnToPage(page - 1);
  };

  useEffect(() => {
    const root = frameRef.current!.parentElement!;
    let timer: number;
    const wake = () => {
      root.dataset.idle = "false";
      clearTimeout(timer);
      timer = window.setTimeout(() => { root.dataset.idle = "true"; }, 2800);
    };
    wake();
    root.addEventListener("pointermove", wake);
    root.addEventListener("pointerdown", wake);
    root.addEventListener("keydown", wake);
    return () => {
      clearTimeout(timer);
      root.removeEventListener("pointermove", wake);
      root.removeEventListener("pointerdown", wake);
      root.removeEventListener("keydown", wake);
    };
  }, []);

  // Measure the outer reader first so moving the controls cannot feed back into the layout.
  const fit = useCallback(() => {
    const frame = frameRef.current!, stage = stageRef.current!;
    const root = frame.parentElement!;
    const { columns, sideControls } = readerLayout(root.clientWidth, root.clientHeight, ratio);
    root.dataset.sideControls = String(sideControls);
    const size = readerPageSize(frame.clientWidth, frame.clientHeight, ratio, columns);
    stage.style.width = `${size.width * columns}px`;
    stage.style.height = `${size.height}px`;
    return size.width;
  }, [ratio]);

  // Reserve the final layout before the browser scrolls to #leer, even on a slow import.
  useLayoutEffect(() => {
    if (stageRef.current) fit();
  }, [fit]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let cancelled = false;
    const observer = new ResizeObserver(() => {
      const flip = flipRef.current;
      if (!flip || !stageRef.current) return;
      flip.getSettings().minWidth = fit();
      flip.update();
    });
    const book = document.createElement("div");
    stage.appendChild(book);
    flipbook.pages.forEach((src, pageIndex) => {
      const page = document.createElement("div");
      page.className = "flipbook-page";
      if (pageIndex === 0 || pageIndex === total - 1) page.dataset.density = "hard";
      const image = document.createElement("img");
      image.src = src;
      image.alt = `Página ${pageIndex + 1} de ${title}`;
      image.draggable = false;
      image.loading = pageIndex < 4 ? "eager" : "lazy";
      image.decoding = "async";
      page.appendChild(image);
      book.appendChild(page);
    });
    import("page-flip").then(({ PageFlip }) => {
      if (cancelled) return;
      const width = flipbook.width || 1131;
      const height = flipbook.height || 1600;
      const flip = new PageFlip(book, {
        width, height, size: "stretch", autoSize: false,
        minWidth: fit(), maxWidth: 8192, minHeight: 1, maxHeight: 8192,
        showCover: true, usePortrait: true, mobileScrollSupport: false,
        showPageCorners: false, maxShadowOpacity: 0.35,
        flippingTime: 600,
      });
      flip.loadFromHTML(book.querySelectorAll<HTMLElement>(".flipbook-page"));
      book.style.minWidth = "0";
      flip.on<string>("changeState", event => setTurning(event.data === "flipping"));
      flip.on<number>("flip", (event) => setIndex(event.data));
      flip.on<"portrait" | "landscape">("changeOrientation", (event) => setPortrait(event.data === "portrait"));
      setPortrait(flip.getOrientation() === "portrait");
      flipRef.current = flip;
      observer.observe(frameRef.current!.parentElement!);
      observer.observe(frameRef.current!);
      if (document.activeElement === document.body || document.activeElement?.id === "open-edition") {
        frameRef.current?.focus({ preventScroll: true });
      }
      setReady(true);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => {
      cancelled = true;
      observer.disconnect();
      try { flipRef.current?.destroy(); } catch { /* ya desmontado */ }
      flipRef.current = null;
      stage.innerHTML = "";
    };
  }, [flipbook, fit, title, total]);

  useEffect(() => {
    const onFullscreen = () => setFullscreen(document.fullscreenElement === frameRef.current?.parentElement);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => document.removeEventListener("fullscreenchange", onFullscreen);
  }, []);

  // Safari en iPhone puede no ofrecer pantalla completa para elementos HTML.
  useEffect(() => {
    if (!expanded) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", escape);
    };
  }, [expanded]);

  const toggleFullscreen = () => {
    const root = frameRef.current?.parentElement;
    if (!root) return;
    if (expanded) setExpanded(false);
    else if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else if (document.fullscreenEnabled) void root.requestFullscreen().catch(() => setExpanded(true));
    else setExpanded(true);
  };

  const shift = singleCover && !turning ? (index === total - 1 ? 25 : -25) : 0;
  const percent = Math.round(view.scale * 100);
  const hint = view.scale > 1 ? "Arrastra para desplazarte. Doble toque para ajustar." : "Doble clic o dos toques para ampliar. También puedes separar dos dedos o usar Ctrl + rueda.";
  const rangePage = seekPage ?? (index + pages.length === total ? total : index + 1);
  const progress = total > 1 ? (rangePage - 1) / (total - 1) : 1;
  return <div className="flipbook-reader" data-expanded={expanded} data-zoomed={view.scale > 1}>
    {toolbar}
    <div className="flipbook-reader__frame" ref={frameRef} tabIndex={0}
      role="group" aria-label={`Páginas de ${title}. ${hint}`} data-zoomed={view.scale > 1} data-turning={turning}>
      {failed ? <p className="flipbook-reader__error">No se pudo cargar el lector. Recarga la página.</p> :
        <div className="flipbook-reader__stage" ref={stageRef} data-ready={ready} data-smooth={smooth || turning}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale}) translateX(${shift}%)` }} />}
    </div>
    <div className="flipbook-reader__controls">
      <div className="flipbook-reader__group">
        <button className="flipbook-reader__prev" type="button" onClick={() => turn(-1)} disabled={!ready || index === 0 || turning} aria-label="Página anterior"><ArrowLeft /></button>
        <div className="flipbook-reader__position">
          <span aria-live="polite">{seekPage ?? pages.join("–")} / {total}</span>
          <input type="range" aria-label="Ir a la página" min={1} max={total} value={rangePage}
            disabled={!ready || turning || total < 2} aria-valuetext={`${seekPage ?? pages.join("–")} de ${total}`}
            style={{ backgroundSize: `${progress * 100}% 2px, 100% 2px` }}
            onKeyDown={event => {
              // One arrow press advances a whole spread, including the single covers.
              if (event.key === "ArrowRight" || event.key === "ArrowUp") {
                event.preventDefault();
                jump(Math.min(total, index + pages.length + 1));
              } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
                event.preventDefault();
                jump(Math.max(1, index));
              }
            }}
            onPointerDown={event => {
              seeking.current = true;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onChange={event => {
              const page = event.currentTarget.valueAsNumber;
              if (seeking.current) setSeekPage(page);
              else jump(page);
            }}
            onPointerUp={event => {
              seeking.current = false;
              jump(event.currentTarget.valueAsNumber);
              setSeekPage(null);
            }}
            onPointerCancel={() => { seeking.current = false; setSeekPage(null); }} />
        </div>
        <button className="flipbook-reader__next" type="button" onClick={() => turn(1)} disabled={!ready || index + pages.length >= total || turning} aria-label="Página siguiente"><ArrowRight /></button>
      </div>
      <div className="flipbook-reader__tools">
        <button type="button" onClick={() => zoom(-0.25)} disabled={!ready || turning || view.scale === 1} aria-label="Reducir zoom"><Minus size={17} /></button>
        <button type="button" className="flipbook-reader__reset" onClick={() => zoom(0)} title="Ajustar a la pantalla (0)" aria-label={`Ajustar a la pantalla, zoom actual ${percent}%`}>{percent}%</button>
        <button type="button" onClick={() => zoom(0.25)} disabled={!ready || turning || view.scale >= maxZoom} aria-label="Aumentar zoom"><Plus size={17} /></button>
        <button className="flipbook-reader__width" type="button" onClick={fitWidth} disabled={!ready || turning} title="Ajustar al ancho" aria-label="Ajustar al ancho"><MoveHorizontal size={18} /></button>
        <button type="button" onClick={toggleFullscreen} aria-label={fullscreen || expanded ? "Salir de pantalla completa" : "Pantalla completa"}>{fullscreen || expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}</button>
      </div>
    </div>
  </div>;
}
