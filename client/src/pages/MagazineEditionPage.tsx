import { FrontLayout } from "@/components/FrontLayout";
import { Missing, PageCover } from "@/components/Publication";
import ImageLightbox from "@/components/ImageLightbox";
import { lazy, Suspense, useEffect, useState } from "react";
import { safeImageUrl } from "@/lib/utils";
import { ArrowLeft, Check, Link2, X } from "lucide-react";
import { Link, useRoute } from "wouter";
import { useMagazineEditions } from "@/lib/magazineCatalog";
import { PageSkeleton } from "@/components/EditorialSkeleton";
import { hasFlipbook } from "@/lib/flipbook";

const FlipbookReader = lazy(() => import("@/components/FlipbookReader"));

export default function MagazineEditionPage() {
  const [, params] = useRoute("/revista/:number");
  const [catalog, catalogLoading] = useMagazineEditions();
  const edition = catalog.find(item => item.number === (params?.number || ""));
  const [isReaderOpen, setIsReaderOpen] = useState(
    () => typeof window !== "undefined" && window.location.hash === "#leer"
  );
  const [copied, setCopied] = useState(false);

  const [preview, setPreview] = useState<number | null>(null);
  useEffect(() => {
    // Opening a shared link on this same volume does not remount the route.
    const syncReader = () => setIsReaderOpen(window.location.hash === "#leer");
    window.addEventListener("hashchange", syncReader);
    return () => window.removeEventListener("hashchange", syncReader);
  }, []);
  const closeReader = () => {
    setIsReaderOpen(false);
    if (window.location.hash === "#leer")
      history.replaceState(history.state, "", location.pathname + location.search);
    document.getElementById("open-edition")?.focus();
  };
  useEffect(() => {
    if (!edition || !isReaderOpen) return;
    const timer = window.setTimeout(
      () => document.getElementById("magazine-inline-reader")?.scrollIntoView({ block: "start" }),
      120
    );
    return () => window.clearTimeout(timer);
  }, [edition, isReaderOpen]);

  if (!edition)
    return (
      <FrontLayout>
        {catalogLoading ? (
          <PageSkeleton label="Cargando edición" />
        ) : (
          <Missing
            title="Esta edición todavía no está en el archivo."
            href="/sobre-moda"
            label="Volver a La revista"
          />
        )}
      </FrontLayout>
    );

  const readerProps = edition.embedHtml
    ? { srcDoc: edition.embedHtml, sandbox: "allow-scripts allow-popups allow-presentation allow-forms" }
    : { src: edition.iframe || edition.src };
  const heroImage = safeImageUrl(edition.heroImage);
  const ownReader = hasFlipbook(edition) ? edition.flipbook : null;
  const copyReaderLink = async () => {
    const url = `${window.location.origin}/revista/${edition.number}#leer`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copia este enlace", url);
    }
  };
  const cover = safeImageUrl(edition.coverImage);
  const pages = edition.previewPages.slice(0, 12).flatMap((page, index) => {
    const src = safeImageUrl(page.image);
    return src
      ? [
          {
            src,
            alt: `Página ${index + 1} de ${edition.title}`,
            caption: [page.label, page.title, page.text].filter(Boolean).join(" · "),
          },
        ]
      : [];
  });
  const available = Boolean(ownReader || edition.embedHtml || edition.iframe || edition.src);
  return (
    <FrontLayout>
      <PageCover
        compact
        banner={{
          image: heroImage,
          position: edition.heroPosition,
          kicker: `LIGHT / Vol. ${edition.number} · ${edition.date}`,
          title: edition.title,
          dek: edition.dek,
        }}
      >
        <Link href="/sobre-moda" className="front-read">
          <ArrowLeft size={15} /> Todas las ediciones
        </Link>
      </PageCover>
      <section className="front-block press-issue" aria-labelledby="inside-edition">
        <header className="front-heading">
          <div>
            <h2 id="inside-edition">Dentro de la edición</h2>
            <p>{pages.length ? "Selecciona una página para ampliarla." : edition.coverNote}</p>
          </div>
          <button
            id="open-edition"
            type="button"
            className="front-catalog"
            disabled={!available}
            aria-expanded={isReaderOpen}
            aria-controls="magazine-inline-reader"
            onClick={() => (isReaderOpen ? closeReader() : setIsReaderOpen(true))}
          >
            {!available ? "Próximamente" : isReaderOpen ? "Cerrar edición" : "Abrir edición completa"}
          </button>
        </header>
        <div className="press-issue__layout">
          {cover && <img className="press-issue__cover" src={cover} alt={`Portada de ${edition.title}`} />}
          {pages.length > 0 && (
            <div className="press-samples">
              {pages.map((page, index) => (
                <button type="button" key={index} onClick={() => setPreview(index)}>
                  <img src={page.src} alt={page.alt} loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
      {preview !== null && pages[preview] && (
        <ImageLightbox images={pages} index={preview} onIndexChange={setPreview} onClose={() => setPreview(null)} />
      )}
      {available && isReaderOpen && (
        <section className="press-reader" id="magazine-inline-reader" aria-label={`Lector de ${edition.title}`}>
          <div className="press-reader-bar">
            <div>
              <p className="eyebrow">Lector digital</p>
              <strong>{edition.title}</strong>
            </div>
            <span className="press-reader-actions">
              <button type="button" onClick={() => void copyReaderLink()} aria-label="Copiar enlace del lector">
                {copied ? <Check size={18} /> : <Link2 size={18} />}
                <span>{copied ? "Copiado" : "Copiar enlace"}</span>
              </button>
              <button type="button" onClick={closeReader} aria-label="Cerrar lector">
                <X size={20} />
              </button>
            </span>
          </div>
          {ownReader ? (
            <Suspense fallback={<div className="flipbook-reader" />}>
              <FlipbookReader flipbook={ownReader} title={edition.title} />
            </Suspense>
          ) : (
            <iframe {...readerProps} title={`Lector digital de ${edition.title}`} allow="fullscreen" />
          )}
        </section>
      )}
    </FrontLayout>
  );
}
