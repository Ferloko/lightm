import { useState, useRef, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Monitor, Tablet, Smartphone } from "lucide-react";
import CreatorDialog from "./CreatorDialog";

// A dedicated viewport lets the actual site media queries run at the selected device width.
export default function DevicePreview({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const [size, setSize] = useState(
    window.innerWidth <= 600 ? 390 : window.innerWidth < 1080 ? 768 : 1366
  );
  const [body, setBody] = useState<HTMLElement>();
  const outer = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(640);
  useEffect(() => {
    const container = outer.current!;
    const fit = () => {
      const ratio = Math.min(1, container.clientWidth / size);
      setScale(ratio);
      setHeight(Math.floor(container.clientHeight / ratio));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    fit();
    return () => observer.disconnect();
  }, [size]);
  return (
    <CreatorDialog title="Vista previa" wide close={close}>
      <div className="ac-devices">
        {[
          { Icon: Monitor, label: "Escritorio", width: 1366 },
          { Icon: Tablet, label: "Tableta", width: 768 },
          { Icon: Smartphone, label: "Móvil", width: 390 },
        ].map(({ Icon, label, width }) => (
          <button
            key={width}
            aria-label={label}
            aria-pressed={size === width}
            onClick={() => setSize(width)}
          >
            <Icon size={17} />
            <span>{label}</span>
          </button>
        ))}
        <small>{size} px</small>
      </div>
      <div ref={outer} className="ac-viewport">
        <iframe
          title="Artículo en vista previa"
          srcDoc='<!doctype html><html lang="es"><head></head><body></body></html>'
          style={{ width: size, height, transform: "scale(" + scale + ")" }}
          onLoad={e => {
            const doc = e.currentTarget.contentDocument!;
            if (doc.body === body) return;
            doc.documentElement.className = document.documentElement.className;
            doc.documentElement.lang = "es";
            document.head
              .querySelectorAll('link[rel="stylesheet"],style')
              .forEach(node => doc.head.append(node.cloneNode(true)));
            doc.addEventListener(
              "click",
              ev => {
                ev.preventDefault();
                ev.stopPropagation();
              },
              true
            );
            doc.addEventListener("submit", ev => ev.preventDefault(), true);
            doc.addEventListener("keydown", ev => {
              if (ev.key === "Escape") close();
              if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "s")
                ev.preventDefault();
            });
            setBody(doc.body);
          }}
        />
        {body &&
          createPortal(<div className="reader-page">{children}</div>, body)}
      </div>
    </CreatorDialog>
  );
}
