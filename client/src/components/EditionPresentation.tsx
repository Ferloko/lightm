import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { PageCover } from "@/components/Publication";
import type { MagazineEdition } from "@/lib/magazines";
import { hasFlipbook } from "@/lib/flipbook";
import { safeImageUrl } from "@/lib/utils";

export function samplePages(edition: MagazineEdition, includeEmpty = false) {
  return edition.previewPages
    .slice(0, 12)
    .map((page, index) => ({
      src: safeImageUrl(page.image),
      alt: `Página ${index + 1} de ${edition.title}`,
      caption: [page.label, page.title, page.text].filter(Boolean).join(" · "),
    }))
    .filter(page => includeEmpty || page.src);
}

type Props = {
  edition: MagazineEdition;
  pages?: ReturnType<typeof samplePages>;
  readerOpen?: boolean;
  onToggleReader?: () => void;
  onPreview?: (index: number) => void;
  editor?: {
    title: ReactNode;
    dek: ReactNode;
    cover: ReactNode;
    selected: number | null;
  };
};

export function EditionPresentation({
  edition,
  editor,
  pages = samplePages(edition, !!editor),
  readerOpen,
  onToggleReader,
  onPreview,
}: Props) {
  const cover = safeImageUrl(edition.coverImage);
  const available =
    hasFlipbook(edition) || edition.embedHtml || edition.iframe || edition.src;
  return (
    <>
      <PageCover
        compact
        fields={editor}
        banner={{
          image: edition.heroImage || "",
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
      <section
        className="front-block press-issue"
        aria-label="Dentro de la edición"
      >
        <header className="front-heading">
          <div>
            <h2>Dentro de la edición</h2>
            <p>
              {editor
                ? "Selecciona una página para editarla."
                : pages.length
                  ? "Selecciona una página para ampliarla."
                  : edition.coverNote}
            </p>
          </div>
          <button
            id={onToggleReader ? "open-edition" : undefined}
            type="button"
            className="front-catalog"
            disabled={!available || !onToggleReader}
            aria-expanded={readerOpen}
            aria-controls={
              onToggleReader ? "magazine-inline-reader" : undefined
            }
            onClick={onToggleReader}
          >
            {!available
              ? "Próximamente"
              : readerOpen
                ? "Cerrar edición"
                : "Abrir edición completa"}
          </button>
        </header>
        <div className="press-issue__layout">
          {editor
            ? editor.cover
            : cover && (
                <img
                  className="press-issue__cover"
                  src={cover}
                  alt={`Portada de ${edition.title}`}
                />
              )}
          {pages.length > 0 && (
            <div className="press-samples">
              {pages.map((page, index) => (
                <button
                  type="button"
                  key={index}
                  aria-pressed={editor ? editor.selected === index : undefined}
                  onClick={() => onPreview?.(index)}
                >
                  {page.src ? (
                    <img src={page.src} alt={page.alt} loading="lazy" />
                  ) : (
                    <span aria-label={page.alt}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
