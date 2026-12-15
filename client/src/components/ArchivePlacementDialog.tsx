import { usePublishedStories } from "@/hooks/usePublishedStories";
import { homeLayout } from "@/lib/homeLayout";
import { useHomepageFeature } from "@/lib/homepageContent";
import FrontHero from "./FrontHero";
import { Latest } from "./FrontStories";
import { ArchiveHighlights } from "./ArchiveHighlights";
import PagePreview from "./PagePreview";
import "@/styles/featured.css";
import { useEffect, useState } from "react";
import { Check, Save, X } from "lucide-react";
import {
  useArchivePlacements,
  type ArchivePlacements,
  saveArchivePlacement,
  type ArchivePlacement,
} from "@/lib/archivePlacements";
import { describeError } from "@/lib/supabase";
import type { EditorialArticle } from "@/lib/editorial";

type PlacementKey = keyof Omit<ArchivePlacement, "order">;
type Slot = {
  key: PlacementKey;
  group: "Homepage" | "Archivo";
  label: string;
  description: string;
  usesOrder?: boolean;
};

const emptyPlacement: ArchivePlacement = {
  spotlight: false,
  mustRead: false,
  latest: false,
  homeHero: false,
  homeFeature: false,
  homeSelection: false,
  order: 1,
};
const slots: Slot[] = [
  {
    key: "homeHero",
    group: "Homepage",
    label: "Hero",
    description: "Apertura de la portada. Con varias historias se activa el carrusel.",
    usesOrder: true,
  },
  {
    key: "homeFeature",
    group: "Homepage",
    label: "Feature",
    description: "La tarjeta grande de «Lo último». Tiene prioridad el orden más bajo.",
    usesOrder: true,
  },
  {
    key: "homeSelection",
    group: "Homepage",
    label: "Selección",
    description: "Las historias que acompañan a la tarjeta principal de «Lo último».",
    usesOrder: true,
  },
  {
    key: "spotlight",
    group: "Archivo",
    label: "Spotlight",
    description: "La historia en formato panorámico del Archivo.",
    usesOrder: true,
  },
  {
    key: "mustRead",
    group: "Archivo",
    label: "Imprescindibles",
    description: "La lista de lecturas imprescindibles.",
    usesOrder: true,
  },
  {
    key: "latest",
    group: "Archivo",
    label: "Lo último",
    description: "Prioridad en la primera cuadrícula del Archivo.",
    usesOrder: true,
  },
];

/** Tiny page schematic: where the slot sits on its page. */
function SlotDiagram({ slot }: { slot: PlacementKey }) {
  return (
    <span className={`placement-diagram placement-diagram--${slot}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

function SlotPreview({
  slot,
  article,
  placements,
  placement,
}: {
  slot: Slot;
  article: EditorialArticle;
  placements: ArchivePlacements;
  placement: ArchivePlacement;
}) {
  const { articles } = usePublishedStories();
  const [feature] = useHomepageFeature();
  const items = [article, ...articles.filter(item => item.id !== article.id)];
  const key = slot.key;
  // Simulate the focused option even while the editor is deciding whether to select it.
  const draft = { ...placements, [article.id]: { ...placement, [key]: true } };
  const { heroes, lead, stories } = homeLayout(items, draft);
  const heroIndex = heroes.findIndex(item => item.id === article.id);
  const inFeature = lead?.id === article.id;
  return (
    <>
      <PagePreview width={1080} label={slot.group + " · " + slot.label}>
        <div className="front press slot-view" inert>
          {key === "homeHero" ? (
            <FrontHero articles={heroes} initialId={article.id} />
          ) : key === "homeFeature" || key === "homeSelection" ? (
            <Latest feature={feature} lead={lead} stories={stories} />
          ) : (
            <ArchiveHighlights articles={items} placements={draft} only={key} />
          )}
        </div>
      </PagePreview>
      {key === "homeHero" && (
        <p className="placement-dialog__note">
          {heroes.length > 1
            ? `Posición ${heroIndex + 1} de ${heroes.length}. El carrusel avanza cada 5 segundos.`
            : "Con una historia, el Hero se mantiene fijo. Añade otra para activar el carrusel."}
        </p>
      )}
      {((key === "homeFeature" && !inFeature) || (key === "homeSelection" && (inFeature || heroIndex >= 0))) && (
        <p className="placement-dialog__note">
          Esta historia ya ocupa otro espacio o tiene menor prioridad. La apertura evita repetir artículos.
        </p>
      )}
      {(article.status !== "published" || article.isVisible === false) && (
        <p className="placement-dialog__note">Solo aparecerá cuando esté publicada y visible.</p>
      )}
    </>
  );
}

export default function ArchivePlacementDialog({
  article,
  onClose,
  onSaved,
}: {
  article: EditorialArticle;
  onClose: () => void;
  onSaved: (placement: ArchivePlacement) => void;
}) {
  const [placements, loading] = useArchivePlacements();
  const [patch, setPatch] = useState<Partial<ArchivePlacement>>({});
  const placement = { ...emptyPlacement, ...placements[article.id], ...patch };
  const [focusedKey, setFocusKey] = useState<PlacementKey | null>(null);
  const focusKey = focusedKey ?? slots.find(slot => placement[slot.key])?.key ?? "homeHero";
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const toggle = (key: PlacementKey) => {
    setFocusKey(key);
    setPatch(value => ({ ...value, [key]: !placement[key] }));
  };
  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await saveArchivePlacement(article.id, placement);
      onSaved(placement);
      onClose();
    } catch (cause) {
      setError(`No se pudo guardar la ubicación: ${describeError(cause)}`);
    } finally {
      setSaving(false);
    }
  };
  const selectedCount = slots.filter(slot => placement[slot.key]).length;
  const needsOrder = slots.some(slot => slot.usesOrder && placement[slot.key]);
  const focused = slots.find(slot => slot.key === focusKey) || slots[0];

  return (
    <div
      className="archive-placement-backdrop"
      role="presentation"
      onMouseDown={event => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <section
        className="placement-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="archive-placement-title"
      >
        <header className="placement-dialog__head">
          <div>
            <p className="eyebrow">Editorial / Ubicación</p>
            <h2 id="archive-placement-title">¿Dónde aparece “{article.title || "Sin título"}”?</h2>
          </div>
          <button className="placement-dialog__close" type="button" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </header>
        <div className="placement-dialog__body">
          <div className="placement-dialog__options">
            {(["Homepage", "Archivo"] as const).map(group => (
              <fieldset key={group}>
                <legend>{group}</legend>
                {slots
                  .filter(slot => slot.group === group)
                  .map(slot => (
                    <label
                      key={slot.key}
                      className={`placement-option${placement[slot.key] ? " is-checked" : ""}${focusKey === slot.key ? " is-focused" : ""}`}
                      onMouseEnter={() => setFocusKey(slot.key)}
                      onFocus={() => setFocusKey(slot.key)}
                    >
                      <input type="checkbox" checked={placement[slot.key]} onChange={() => toggle(slot.key)} />
                      <SlotDiagram slot={slot.key} />
                      <span className="placement-option__copy">
                        <strong>{slot.label}</strong>
                        <small>{slot.description}</small>
                      </span>
                      <span className="placement-option__check" aria-hidden="true">
                        <Check size={13} />
                      </span>
                    </label>
                  ))}
              </fieldset>
            ))}
            {needsOrder && (
              <label className="placement-order">
                <span>
                  <strong>Orden</strong>
                  <small>Posición compartida en las ubicaciones seleccionadas. El 1 va primero.</small>
                </span>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={placement.order}
                  onChange={event =>
                    setPatch({
                      ...patch,
                      order: Math.min(99, Math.max(1, Math.trunc(Number(event.target.value)) || 1)),
                    })
                  }
                />
              </label>
            )}
          </div>
          <aside className="placement-dialog__preview" aria-label="Vista previa de la ubicación">
            <p className="eyebrow">Vista previa {placement[focused.key] ? "" : "· sin seleccionar"}</p>
            <SlotPreview slot={focused} article={article} placements={placements} placement={placement} />
          </aside>
        </div>
        <footer className="placement-dialog__actions">
          <span>
            {selectedCount
              ? `${selectedCount} ${selectedCount === 1 ? "ubicación" : "ubicaciones"}`
              : "Sin ubicaciones manuales"}
          </span>
          <div>
            <button className="admin-secondary" type="button" onClick={onClose}>
              Cancelar
            </button>
            <button
              className="admin-primary"
              type="button"
              onClick={() => void save()}
              disabled={saving || loading}
            >
              <Save size={14} /> {saving ? "Guardando…" : "Guardar ubicación"}
            </button>
          </div>
        </footer>
        {error && (
          <p className="admin-notice admin-notice--error" role="alert">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
