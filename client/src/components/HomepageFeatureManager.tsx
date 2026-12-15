import { ArrowUpRight, Link2, Monitor, RotateCcw, Save, Smartphone, Unlink } from "lucide-react";
import { useEffect, useState } from "react";
import type { EditorialArticle } from "@/lib/editorial";
import { usePublishedStories } from "@/hooks/usePublishedStories";
import { homeLayout } from "@/lib/homeLayout";
import FrontHero from "./FrontHero";
import { Latest } from "./FrontStories";
import { keepLinksInPlace } from "./PagePreview";
import "@/styles/featured.css";
import { saveArchivePlacement, useArchivePlacements } from "@/lib/archivePlacements";
import { describeError, supabase } from "@/lib/supabase";
import {
  defaultHomepageFeature,
  fetchHomepageFeature,
  getHomepageFeature,
  saveHomepageFeature,
  type HomepageFeatureContent,
} from "@/lib/homepageContent";
import { safeHref } from "@/lib/utils";
import { ImageUrlFrame, InlineText } from "@/components/InlineEditing";
import HomepageVoicesEditor from "@/components/HomepageVoicesEditor";
import SiteMenuEditor from "@/components/SiteMenuEditor";

type Device = "desktop" | "mobile";
const fields: (keyof HomepageFeatureContent)[] = [
  "eyebrow",
  "title",
  "excerpt",
  "author",
  "readingTime",
  "asideQuote",
  "image",
  "ctaLabel",
  "ctaHref",
];

type Block = "hero" | "feature" | "voices" | "menu";
const blocks: { id: Block; label: string; hint: string }[] = [
  { id: "hero", label: "Hero", hint: "Apertura y carrusel" },
  { id: "feature", label: "Lo último", hint: "Feature y selección" },
  { id: "voices", label: "Cartas de estilo", hint: "Fotografía de fondo, cita y enlace" },
  { id: "menu", label: "Menú lateral", hint: "Imagen del menú de tres rayas" },
];

/** Hoja Destacado: los bloques destacados de la portada, cada uno con su editor visual. */
export default function HomepageFeatureManager({
  readOnly = false,
  onPlace,
}: {
  readOnly?: boolean;
  onPlace?: (article: EditorialArticle) => void;
}) {
  const [block, setBlock] = useState<Block>("hero");
  return (
    <div className="wysiwyg-blocks-wrap">
      <div className="wysiwyg-blocks" role="tablist" aria-label="Bloque destacado">
        {blocks.map(item => (
          <button
            type="button"
            role="tab"
            aria-selected={block === item.id}
            className={block === item.id ? "is-active" : ""}
            key={item.id}
            onClick={() => setBlock(item.id)}
          >
            <strong>{item.label}</strong>
            <small>{item.hint}</small>
          </button>
        ))}
      </div>
      {block === "hero" ? (
        <HeroEditor onPlace={readOnly ? undefined : onPlace} />
      ) : block === "feature" ? (
        <FeatureEditor readOnly={readOnly} />
      ) : block === "voices" ? (
        <HomepageVoicesEditor readOnly={readOnly} />
      ) : (
        <SiteMenuEditor readOnly={readOnly} />
      )}
    </div>
  );
}

function HeroEditor({ onPlace }: { onPlace?: (article: EditorialArticle) => void }) {
  const { articles, loading } = usePublishedStories();
  const [placements, pending] = useArchivePlacements();
  const { heroes } = homeLayout(articles, placements);
  const [id, setId] = useState("");
  const choice = articles.find(article => article.id === id);
  const automatic = !!heroes.length && !placements[heroes[0].id]?.homeHero;
  return (
    <section className="wysiwyg-manager">
      <header className="wysiwyg-toolbar">
        <div>
          <p className="eyebrow">Portada / Hero</p>
          <h2>Historias de apertura</h2>
        </div>
        {onPlace && (
          <div className="wysiwyg-toolbar__actions">
            <select
              className="hero-choice"
              aria-label="Historia publicada"
              value={id}
              onChange={e => setId(e.target.value)}
            >
              <option value="">Seleccionar historia publicada</option>
              {articles.map(article => (
                <option key={article.id} value={article.id}>
                  {article.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="admin-primary"
              disabled={!choice}
              onClick={() => choice && onPlace(choice)}
            >
              Editar ubicación
            </button>
          </div>
        )}
      </header>
      <p className="wysiwyg-hint">
        Marca Hero en cada historia que quieras incluir. Con dos o más, la portada cambia cada 5 segundos siguiendo
        el orden elegido.
      </p>
      {loading || pending ? (
        <p>Cargando portada…</p>
      ) : !heroes.length ? (
        <p>Todavía no hay historias publicadas.</p>
      ) : (
        <>
          <div className="front press studio-hero" onClickCapture={keepLinksInPlace}>
            <FrontHero articles={heroes} />
          </div>
          <ol className="hero-sequence">
            {heroes.map((article, i) => (
              <li key={article.id}>
                <span>{automatic ? "Automática" : String(i + 1).padStart(2, "0")}</span>
                <strong>{article.title}</strong>
                {onPlace && (
                  <button className="wysiwyg-link" type="button" onClick={() => onPlace(article)}>
                    Editar ubicación
                  </button>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

const labels: Partial<Record<keyof HomepageFeatureContent, string>> = {
  title: "Título",
  excerpt: "Descripción",
  eyebrow: "Etiqueta",
  author: "Autor",
  readingTime: "Tiempo de lectura",
  asideQuote: "Cita opcional",
  ctaLabel: "Texto del botón",
};

/**
 * Destacado de la portada editado sobre su propio diseño: el bloque se ve exactamente como en
 * la portada (mismas clases y estilos) y cada texto o imagen se cambia en su sitio.
 */
function FeatureEditor({ readOnly = false }: { readOnly?: boolean }) {
  const [value, setValue] = useState<HomepageFeatureContent>(() => getHomepageFeature());
  const [saved, setSaved] = useState<HomepageFeatureContent>(() => getHomepageFeature());
  const [saving, setSaving] = useState(false);
  const { articles } = usePublishedStories();
  const [notice, setNotice] = useState("");
  const [device, setDevice] = useState<Device>("desktop");
  const [placements] = useArchivePlacements();
  const update = (patch: Partial<HomepageFeatureContent>) => setValue(current => ({ ...current, ...patch }));

  useEffect(() => {
    let active = true;
    void fetchHomepageFeature().then(remote => {
      if (active) {
        setValue(remote);
        setSaved(remote);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // Si un artículo está asignado al espacio Feature, sus textos e imagen mandan (igual que en la portada).
  const { lead: featureArticle, stories } = homeLayout(articles, placements);
  const locked = Boolean(featureArticle);
  const visibleQuote =
    locked && !value.updatedAt && value.asideQuote === defaultHomepageFeature.asideQuote ? "" : value.asideQuote;
  const dirty = fields.some(key => value[key] !== saved[key]);

  const save = async () => {
    if (value.ctaHref.trim() && !safeHref(value.ctaHref)) {
      setNotice("El destino del botón debe empezar por / o por https://");
      return;
    }
    const next = { ...value, asideQuote: visibleQuote, updatedAt: new Date().toISOString() };
    setSaving(true);
    try {
      await saveHomepageFeature(next);
      setValue(next);
      setSaved(next);
      setNotice(
        supabase
          ? "Destacado guardado. Ya lo ve todo el público."
          : "Destacado guardado en este navegador de demostración."
      );
    } catch (error) {
      setNotice(`No se pudo guardar: ${describeError(error)}`);
    } finally {
      setSaving(false);
    }
  };
  const releaseArticle = async () => {
    if (!featureArticle || !window.confirm(`¿Quitar “${featureArticle.title}” del Feature?`)) return;
    try {
      await saveArchivePlacement(featureArticle.id, {
        ...{
          spotlight: false,
          mustRead: false,
          latest: false,
          homeHero: false,
          homeFeature: false,
          homeSelection: false,
          order: 1,
        },
        ...placements[featureArticle.id],
        homeFeature: false,
      });
      setNotice("El Feature vuelve a usar el contenido del Destacado.");
    } catch (error) {
      setNotice(`No se pudo quitar el artículo: ${describeError(error)}`);
    }
  };

  const ctaTarget =
    safeHref(value.ctaHref) || (featureArticle ? `/historias/${featureArticle.slug || featureArticle.id}` : "");

  return (
    <section className="wysiwyg-manager">
      <header className="wysiwyg-toolbar">
        <div>
          <p className="eyebrow">Homepage / Destacado</p>
          <h2>Edita el bloque tal como se ve.</h2>
        </div>
        <div className="wysiwyg-toolbar__actions">
          <div className="wysiwyg-devices" role="group" aria-label="Tamaño de la vista">
            <button
              type="button"
              className={device === "desktop" ? "is-active" : ""}
              onClick={() => setDevice("desktop")}
              aria-label="Ordenador"
            >
              <Monitor size={15} />
            </button>
            <button
              type="button"
              className={device === "mobile" ? "is-active" : ""}
              onClick={() => setDevice("mobile")}
              aria-label="Móvil"
            >
              <Smartphone size={15} />
            </button>
          </div>
          {!readOnly && (
            <button type="button" className="admin-secondary" onClick={() => setValue(saved)} disabled={!dirty}>
              <RotateCcw size={14} /> Descartar
            </button>
          )}
          {!readOnly && (
            <button
              type="button"
              className="admin-primary"
              onClick={() => void save()}
              disabled={saving || !dirty}
            >
              <Save size={15} /> {saving ? "Guardando…" : dirty ? "Guardar cambios" : "Guardado"}
            </button>
          )}
        </div>
      </header>
      {notice && (
        <p className="admin-notice" role="status">
          {notice}
        </p>
      )}
      {locked ? (
        <div className="wysiwyg-lock">
          <Link2 size={15} />
          <p>
            Este bloque muestra el artículo <strong>“{featureArticle!.title}”</strong>, asignado en Páginas →
            Destacar. Su etiqueta, título, bajada, autor e imagen vienen del artículo; aquí puedes cambiar la cita
            y el botón.
          </p>
          {!readOnly && (
            <button type="button" className="admin-secondary" onClick={() => void releaseArticle()}>
              <Unlink size={14} /> Usar contenido propio
            </button>
          )}
        </div>
      ) : (
        <p className="wysiwyg-hint">
          Haz clic en cualquier texto para escribir encima, o en la imagen para cambiarla. Lo que ves es lo que
          verá el público.
        </p>
      )}

      <div className={`wysiwyg-stage wysiwyg-stage--${device}`}>
        <div className="wysiwyg-canvas front press studio-front" onClickCapture={keepLinksInPlace}>
          <Latest
            feature={value}
            lead={featureArticle}
            stories={stories}
            edit={
              readOnly
                ? undefined
                : {
                    field: key => (
                      <InlineText
                        value={key === "asideQuote" ? visibleQuote : value[key]}
                        ariaLabel={labels[key]}
                        placeholder={labels[key]}
                        multiline={["title", "excerpt", "asideQuote"].includes(key)}
                        readOnly={locked && key !== "asideQuote" && key !== "ctaLabel"}
                        onChange={text => update({ [key]: text })}
                      />
                    ),
                    image: (
                      <ImageUrlFrame
                        className="studio-lead-photo"
                        src={value.image}
                        onChange={image => update({ image })}
                        emptyLabel="Haz clic para añadir la imagen"
                      />
                    ),
                  }
            }
          />
        </div>
        <label className="wysiwyg-feature__target">
          <Link2 size={12} />
          <input
            value={value.ctaHref}
            onChange={event => update({ ctaHref: event.target.value })}
            placeholder={
              featureArticle
                ? `/historias/${featureArticle.slug || featureArticle.id} (automático)`
                : "/historias/mi-articulo o https://…"
            }
            readOnly={readOnly}
            aria-label="Destino del botón"
          />
          {ctaTarget && (
            <a href={ctaTarget} target="_blank" rel="noreferrer" aria-label="Probar enlace">
              <ArrowUpRight size={12} />
            </a>
          )}
        </label>
      </div>
      <p className="wysiwyg-footnote">
        {dirty ? "Tienes cambios sin guardar." : "Sin cambios pendientes."}{" "}
        {!readOnly && (
          <button
            type="button"
            className="wysiwyg-link"
            onClick={() => {
              if (window.confirm("¿Volver al texto de ejemplo original?"))
                setValue({ ...defaultHomepageFeature, updatedAt: value.updatedAt });
            }}
          >
            Restaurar ejemplo
          </button>
        )}
      </p>
    </section>
  );
}
