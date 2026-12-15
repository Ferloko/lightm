import { ArrowUpRight, Link2, Monitor, RotateCcw, Save, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { describeError, supabase } from "@/lib/supabase";
import {
  defaultHomepageVoices,
  fetchHomepageVoices,
  getHomepageVoices,
  homepageVoicesFields,
  saveHomepageVoices,
  type HomepageVoicesContent,
} from "@/lib/homepageVoices";
import { safeHref } from "@/lib/utils";
import { Voices } from "./FrontStories";
import { keepLinksInPlace } from "./PagePreview";
import { ImageUrlButton, InlineText } from "@/components/InlineEditing";

type Device = "desktop" | "mobile";

const labels: Partial<Record<keyof HomepageVoicesContent, string>> = {
  label: "Etiqueta",
  title: "Título",
  titleEmphasis: "Título en cursiva",
  quote: "Cita",
  quoteAuthor: "Autor de la cita",
  sideEyebrow: "Antetítulo lateral",
  sideTitle: "Titular lateral",
  sideText: "Texto lateral",
  ctaLabel: "Texto del botón",
};

export default function HomepageVoicesEditor({ readOnly = false }: { readOnly?: boolean }) {
  const [value, setValue] = useState<HomepageVoicesContent>(() => getHomepageVoices());
  const [saved, setSaved] = useState<HomepageVoicesContent>(() => getHomepageVoices());
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [device, setDevice] = useState<Device>("desktop");
  const update = (patch: Partial<HomepageVoicesContent>) => setValue(current => ({ ...current, ...patch }));

  useEffect(() => {
    let active = true;
    void fetchHomepageVoices()
      .then(remote => {
        if (active) {
          setValue(remote);
          setSaved(remote);
        }
      })
      .catch(error => setNotice(`No se pudo cargar: ${describeError(error)}`));
    return () => {
      active = false;
    };
  }, []);

  const dirty = homepageVoicesFields.some(key => value[key] !== saved[key]);
  const ctaTarget = safeHref(value.ctaHref);
  const save = async () => {
    if (value.ctaHref.trim() && !ctaTarget) {
      setNotice("El destino del botón debe empezar por / o por https://");
      return;
    }
    const next = { ...value, updatedAt: new Date().toISOString() };
    setSaving(true);
    try {
      await saveHomepageVoices(next);
      setValue(next);
      setSaved(next);
      setNotice(
        supabase
          ? "Cartas de estilo guardado. Ya lo ve todo el público."
          : "Cartas de estilo guardado en este navegador de demostración."
      );
    } catch (error) {
      setNotice(`No se pudo guardar: ${describeError(error)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="wysiwyg-manager">
      <header className="wysiwyg-toolbar">
        <div>
          <p className="eyebrow">Homepage / Cartas de estilo</p>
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
      <p className="wysiwyg-hint">
        El bloque aparece entre las secciones de portada. Deja la cita o el texto del botón en blanco para
        ocultarlos.
      </p>
      <div className={`wysiwyg-stage wysiwyg-stage--${device}`}>
        <div className="wysiwyg-canvas front press studio-front" onClickCapture={keepLinksInPlace}>
          <Voices
            voices={value}
            edit={
              readOnly
                ? undefined
                : {
                    field: key => (
                      <InlineText
                        value={value[key]}
                        ariaLabel={labels[key]}
                        placeholder={labels[key]}
                        multiline={["title", "titleEmphasis", "quote", "sideTitle", "sideText"].includes(key)}
                        onChange={text => update({ [key]: text })}
                      />
                    ),
                    image: (
                      <ImageUrlButton src={value.image} label="Fondo" onChange={image => update({ image })} />
                    ),
                  }
            }
          />
        </div>
        <label className="wysiwyg-feature__target">
          <Link2 size={12} />
          <input
            value={value.ctaHref}
            readOnly={readOnly}
            aria-label="Destino del botón"
            placeholder="/sobre-moda o https://…"
            onChange={e => update({ ctaHref: e.target.value })}
          />
          {ctaTarget && (
            <a href={ctaTarget} target="_blank" rel="noreferrer" aria-label="Probar enlace">
              <ArrowUpRight size={12} />
            </a>
          )}
        </label>
        <label className="wysiwyg-feature__target">
          Foto
          <input
            value={value.imageAlt}
            aria-label="Descripción de la foto"
            readOnly={readOnly}
            onChange={e => update({ imageAlt: e.target.value })}
          />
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
                setValue({ ...defaultHomepageVoices, updatedAt: value.updatedAt });
            }}
          >
            Restaurar ejemplo
          </button>
        )}
      </p>
    </section>
  );
}
