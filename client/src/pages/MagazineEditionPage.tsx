import { useStoryMetadata } from "@/hooks/useStoryMetadata";
import { editionPath, editionSummary } from "@shared/editionMetadata";
import { useEditionEvents } from "@/lib/audience";
import { FrontLayout } from "@/components/FrontLayout";
import { Missing } from "@/components/Publication";
import { EditionPresentation, samplePages } from "@/components/EditionPresentation";
import ImageLightbox from "@/components/ImageLightbox";
import { lazy, Suspense, useEffect, useState } from "react";
import { Check, Link2, X } from "lucide-react";
import { useRoute } from "wouter";
import { useMagazineEditions } from "@/lib/magazineCatalog";
import { PageSkeleton } from "@/components/EditorialSkeleton";
import { hasFlipbook } from "@/lib/flipbook";

const FlipbookReader = lazy(() => import("@/components/FlipbookReader"));

export default function MagazineEditionPage() {
  const [, params] = useRoute("/revista/:number");
  const [catalog, catalogLoading] = useMagazineEditions();
  const edition = catalog.find(item => item.number === (params?.number || ""));
  useStoryMetadata(edition ? editionSummary(edition) : null);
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

  useEditionEvents(edition?.number, isReaderOpen && !hasFlipbook(edition) &&
    Boolean(edition?.embedHtml || edition?.iframe || edition?.src), preview);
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
  const ownReader = hasFlipbook(edition) ? edition.flipbook : null;
  const copyReaderLink = async () => {
    const url = window.location.origin + editionPath(edition.number, Boolean(ownReader)) + (ownReader ? "" : "#leer");
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copia este enlace", url);
    }
  };
  const pages = samplePages(edition);
  const available = Boolean(ownReader || edition.embedHtml || edition.iframe || edition.src);
  return (
    <FrontLayout>
      <EditionPresentation
        edition={edition}
        pages={pages}
        readerOpen={isReaderOpen}
        onToggleReader={() => (isReaderOpen ? closeReader() : setIsReaderOpen(true))}
        onPreview={setPreview}
      />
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
              <FlipbookReader key={edition.number} volume={edition.number} flipbook={ownReader} title={edition.title} />
            </Suspense>
          ) : (
            <iframe {...readerProps} title={`Lector digital de ${edition.title}`} allow="fullscreen" />
          )}
        </section>
      )}
    </FrontLayout>
  );
}
