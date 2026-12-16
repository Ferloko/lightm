import { useReaderZoom } from "./useReaderZoom";
import { maxZoom } from "@/lib/readerZoom";
import { spread, useReading } from "@/lib/audience";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PageFlip } from "page-flip";
import type { Flipbook } from "@/lib/flipbook";

/**
 * Lector con paso de página para las ediciones que tienen lector propio.
 * page-flip mueve los nodos del DOM, así que las páginas se crean fuera de React.
 */
export default function FlipbookReader({ flipbook, title, volume }: { volume?: string; flipbook: Flipbook; title: string }) {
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
  const { view, smooth, zoom } = useReaderZoom(frameRef, stageRef, singleCover, turn);
  useEffect(() => {
    if (turning || window.matchMedia("(prefers-reduced-motion: reduce)").matches) zoom(0);
  }, [turning, index, zoom]);

  // page-flip pasa a una sola hoja por debajo del doble de minWidth.
  const fit = useCallback(() => {
    const frame = frameRef.current!, stage = stageRef.current!;
    const columns = frame.clientWidth < 640 ? 1 : 2;
    const pageWidth = Math.max(1, Math.floor(Math.min(
      (frame.clientWidth - 24) / columns, (frame.clientHeight - 24) * ratio, flipbook.width || 1131
    )));
    stage.style.width = `${pageWidth * columns}px`;
    stage.style.height = `${Math.ceil(pageWidth / ratio)}px`;
    return pageWidth;
  }, [ratio, flipbook.width]);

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
        minWidth: fit(), maxWidth: width, minHeight: 1, maxHeight: height,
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
  return <div className="flipbook-reader" data-expanded={expanded}>
    <div className="flipbook-reader__frame" ref={frameRef} tabIndex={0}
      role="group" title={hint} aria-label={`Páginas de ${title}. ${hint}`} data-zoomed={view.scale > 1} data-turning={turning}>
      {failed ? <p className="flipbook-reader__error">No se pudo cargar el lector. Recarga la página.</p> :
        <div className="flipbook-reader__stage" ref={stageRef} data-smooth={smooth || turning}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale}) translateX(${shift}%)` }} />}
    </div>
    <div className="flipbook-reader__controls">
      <div className="flipbook-reader__group">
        <button type="button" onClick={() => turn(-1)} disabled={!ready || index === 0 || turning} aria-label="Página anterior"><ChevronLeft size={20} /></button>
        <span aria-live="polite">{pages.join("–")} / {total}</span>
        <button type="button" onClick={() => turn(1)} disabled={!ready || index + pages.length >= total || turning} aria-label="Página siguiente"><ChevronRight size={20} /></button>
      </div>
      <div className="flipbook-reader__group">
        <button type="button" onClick={() => zoom(-0.25)} disabled={!ready || turning || view.scale === 1} aria-label="Reducir zoom"><Minus size={17} /></button>
        <button type="button" className="flipbook-reader__reset" onClick={() => zoom(0)} title="Ajustar a la pantalla (0)" aria-label={`Ajustar a la pantalla, zoom actual ${percent}%`}>{percent}%</button>
        <button type="button" onClick={() => zoom(0.25)} disabled={!ready || turning || view.scale >= maxZoom} aria-label="Aumentar zoom"><Plus size={17} /></button>
      </div>
      <button type="button" onClick={toggleFullscreen} aria-label={fullscreen || expanded ? "Salir de pantalla completa" : "Pantalla completa"}>{fullscreen || expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}</button>
    </div>
  </div>;
}
