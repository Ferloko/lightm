import { useConfirmation } from "./creator/useConfirmation";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  History,
  Image,
  LayoutGrid,
  Minus,
  Quote,
  Save,
  Trash2,
  Heading2,
  Pilcrow,
  X,
  Plus,
  ListTree,
  Eye,
  Send,
  ChevronDown,
} from "lucide-react";
import {
  categories,
  sectionChange,
  eyebrowChange,
  rootBlocks,
  reorder,
  duplicate,
  revisionContent,
} from "@/lib/creator";
import { CreatorImage } from "./creator/CreatorImage";
import { HistoryDialog, useCreatorHistory } from "./creator/History";
import CreatorDialog from "./creator/CreatorDialog";
import RichBlock from "./creator/RichBlock";
import PublishDialog from "./creator/PublishDialog";
import "@/styles/creator.css";
import { useEffect, useRef, useState } from "react";
import type {
  ChangeEvent,
  CSSProperties,
  DragEvent,
  PointerEvent,
  TextareaHTMLAttributes,
} from "react";
import type { EditorialArticle } from "@/lib/editorial";
import type { GridLayout, PageBlock, PageBlockType } from "@/lib/pageBlocks";
import CleanArticlePreview from "@/components/CleanArticlePreview";

import {
  countArticleWords,
  formatReadingTime,
  isAutoReadingTime,
  readingMinutes,
  WORDS_PER_MINUTE,
} from "@/lib/readingTime";

const WORDS_PER_MINUTE_LABEL = `${WORDS_PER_MINUTE} palabras por minuto`;

type Props = {
  user: string;
  article: EditorialArticle;
  canPublish: boolean;
  notice: string;
  onChange: (patch: Partial<EditorialArticle>) => void;
  saving: boolean;
  onSave: () => void;
  onWithdraw: () => void;
  onPublish: (date?: string) => void;
  onBack: () => void;
};
type GridColumn = "left" | "right";

const placeholders: Partial<Record<PageBlockType, string>> = {
  heading: "Escribe un subtítulo…",
  paragraph: "Escribe el siguiente párrafo de tu historia…",
  quote: "Una frase que merece espacio…",
};

function AutoResizeTextarea({
  value,
  onChange,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const fit = () => {
      element.style.height = "auto";
      element.style.height = `${element.scrollHeight}px`;
    };
    fit();
    let width = element.clientWidth;
    const resize = new ResizeObserver(() => {
      if (element.clientWidth === width) return;
      width = element.clientWidth;
      fit();
    });
    resize.observe(element);
    return () => resize.disconnect();
  }, [value]);
  return (
    <textarea
      ref={ref}
      value={value}
      onChange={onChange}
      className={className}
      {...props}
    />
  );
}

function blockLabel(block: PageBlock) {
  return block.type === "paragraph"
    ? "Párrafo"
    : block.type === "heading"
      ? "Subtítulo"
      : block.type === "image"
        ? "Imagen"
        : block.type === "quote"
          ? "Cita"
          : block.type === "divider"
            ? "Separador"
            : block.type === "grid"
              ? "Cuadrícula"
              : "Botón";
}
export default function ArticleDraftEditor({
  user,
  article,
  canPublish,
  notice,
  onChange,
  saving,
  onSave,
  onWithdraw,
  onPublish,
  onBack,
}: Props) {
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const insertion = useRef<number | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [active, setActive] = useState("cover");
  const [gridDialogOpen, setGridDialogOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [focusBlockId, setFocusBlockId] = useState<string | null>(null);
  const editorRef = useRef<HTMLElement>(null);

  // Unsaved changes: compare against the last saved version (a save always stamps a new updatedAt).
  const snapshot = (value: EditorialArticle) =>
    JSON.stringify({ ...value, updatedAt: "" });
  const [savedSnapshot, setSavedSnapshot] = useState(() => snapshot(article));
  useEffect(() => {
    setSavedSnapshot(snapshot(article));
  }, [article.id, article.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = snapshot(article) !== savedSnapshot;
  const history = useCreatorHistory(user, article, dirty);
  const { ask, confirmation } = useConfirmation();
  const [removed, setRemoved] = useState<{
    block: PageBlock;
    index: number;
  } | null>(null);
  useEffect(() => {
    if (!removed) return;
    const timer = window.setTimeout(() => setRemoved(null), 10000);
    return () => window.clearTimeout(timer);
  }, [removed]);
  const save = async () => {
    if (article.scheduledAt) {
      if (
        await ask({
          title: "¿Cancelar la publicación programada?",
          excerpt: article.title,
          description:
            "Los cambios se guardarán como borrador y el artículo dejará de publicarse automáticamente.",
          action: "Guardar como borrador",
        })
      )
        onSave();
      return;
    }
    if (article.status === "published") setPublishOpen(true);
    else onSave();
  };
  const words = countArticleWords(article);
  const minutes = readingMinutes(words);
  const autoReading = isAutoReadingTime(article);

  // Ctrl/Cmd + S preserves the current publication status; closing the tab with unsaved changes asks first.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!document.querySelector("dialog[open]") && !gridDialogOpen) save();
      }
    };
    const onUnload = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onUnload);
    };
  });
  // Newly added blocks scroll into view and receive focus.
  useEffect(() => {
    if (!focusBlockId) return;
    const frame = window.requestAnimationFrame(() => {
      const element = editorRef.current?.querySelector<HTMLElement>(
        `[data-block-id="${focusBlockId}"]`
      );
      element?.scrollIntoView({ behavior: "smooth", block: "center" });
      element
        ?.querySelector<HTMLElement>(
          "textarea, [contenteditable=true],input:not([type=file])"
        )
        ?.focus({ preventScroll: true });
      setFocusBlockId(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [focusBlockId, article.blocks]);

  const leave = async () => {
    if (saving) return;
    if (dirty) {
      if (
        !(await ask({
          title: "¿Salir del editor?",
          excerpt: article.title || "Sin título",
          description:
            "Guardaremos una copia de los cambios en este navegador. Podrás retomarla desde Artículos.",
          action: "Guardar copia y salir",
        }))
      )
        return;
      if (!(await history.store(article))) return;
    }
    onBack();
  };
  const updateBlock = (id: string, patch: Partial<PageBlock>) =>
    onChange({
      blocks: article.blocks.map(block =>
        block.id === id ? { ...block, ...patch } : block
      ),
    });
  const insertBlock = (block: PageBlock) => {
    const blocks = [...article.blocks];
    blocks.splice(insertion.current ?? blocks.length, 0, block);
    insertion.current = null;
    onChange({ blocks });
    setFocusBlockId(block.id);
    setActive(block.id);
  };
  const addBlock = (type: PageBlockType) =>
    insertBlock({
      id: `${type}-${Date.now()}`,
      type,
      x: 0,
      y: 0,
      width: 780,
      height: type === "image" ? 360 : 90,
      content: "",
      caption: "",
      imageAlign: type === "image" ? "full" : undefined,
      fontSize: type === "heading" ? 38 : type === "quote" ? 28 : 17,
      color: "#171717",
    });
  const createGrid = (layout: GridLayout) => {
    insertBlock({
      id: `grid-${Date.now()}`,
      type: "grid",
      x: 0,
      y: 0,
      width: 780,
      height: 360,
      content: "Distribución editorial",
      gridLayout: layout,
      gridSplit: layout === "left" ? 58 : 42,
      gridColumns: { left: [], right: [] },
      fontSize: 16,
      color: "#171717",
    });
    setGridDialogOpen(false);
  };
  const duplicateBlock = (block: PageBlock) => {
    const next = duplicate(article.blocks, block);
    onChange({ blocks: next.blocks });
    setFocusBlockId(next.id);
  };
  const removeBlock = async (block: PageBlock) => {
    const titles: Record<PageBlockType, string> = {
      paragraph: "¿Eliminar este párrafo?",
      heading: "¿Eliminar este subtítulo?",
      image: "¿Eliminar esta imagen?",
      quote: "¿Eliminar esta cita?",
      grid: "¿Eliminar esta cuadrícula?",
      button: "¿Eliminar este botón?",
      divider: "¿Eliminar este separador?",
    };
    const grid = block.type === "grid";
    const hasContent = grid
      ? block.gridColumns?.left.length || block.gridColumns?.right.length
      : block.content.trim() || block.caption?.trim();
    if (
      hasContent &&
      block.type !== "divider" &&
      !(await ask({
        title: titles[block.type],
        description: grid
          ? "Los bloques de ambas columnas seguirán en el artículo por separado."
          : "Podrás deshacerlo durante 10 segundos.",
        action: "Eliminar",
        destructive: true,
        excerpt: grid
          ? undefined
          : block.type === "image"
            ? block.caption
            : block.content.trim().slice(0, 240),
        image: block.type === "image" ? block.content : undefined,
      }))
    )
      return;

    // Only top-level blocks have a delete button. Removing a grid releases its children.
    setRemoved({ block, index: article.blocks.indexOf(block) });
    if (active === block.id) setActive("cover");
    onChange({ blocks: article.blocks.filter(item => item.id !== block.id) });
  };
  function undoRemoval() {
    if (!removed) return;
    const blocks = [...article.blocks];
    let { block } = removed;
    if (block.gridColumns) {
      // Respect edits made during the undo window, including moves to another grid.
      const available = new Set(rootBlocks(blocks).map(b => b.id));
      block = {
        ...block,
        gridColumns: {
          left: block.gridColumns.left.filter(id => available.has(id)),
          right: block.gridColumns.right.filter(id => available.has(id)),
        },
      };
    }
    blocks.splice(removed.index, 0, block);
    onChange({ blocks });
    setRemoved(null);
    setActive(block.id);
    setFocusBlockId(block.id);
  }
  const removeFromGrid = (id: string) =>
    onChange({
      blocks: article.blocks.map(block =>
        block.type === "grid" && block.gridColumns
          ? {
              ...block,
              gridColumns: {
                left: block.gridColumns.left.filter(item => item !== id),
                right: block.gridColumns.right.filter(item => item !== id),
              },
            }
          : block
      ),
    });
  const moveBlock = (id: string, direction: 1 | -1) => {
    onChange({ blocks: reorder(article.blocks, id, direction) });
    setFocusBlockId(id);
  };
  const placeInGrid = (
    gridId: string,
    column: GridColumn,
    blockId = draggedBlockId
  ) => {
    if (!blockId || blockId === gridId) return;
    const grid = article.blocks.find(block => block.id === gridId);
    if (
      grid?.type !== "grid" ||
      !article.blocks.some(b => b.id === blockId && b.type !== "grid")
    )
      return;
    const nextColumns = {
      left: grid.gridColumns?.left.filter(id => id !== blockId) || [],
      right: grid.gridColumns?.right.filter(id => id !== blockId) || [],
    };
    nextColumns[column] = [...nextColumns[column], blockId];
    onChange({
      blocks: article.blocks.map(block =>
        block.type === "grid"
          ? {
              ...block,
              gridColumns:
                block.id === gridId
                  ? nextColumns
                  : {
                      left:
                        block.gridColumns?.left.filter(id => id !== blockId) ||
                        [],
                      right:
                        block.gridColumns?.right.filter(id => id !== blockId) ||
                        [],
                    },
            }
          : block
      ),
    });
    setDraggedBlockId(null);
  };
  const topLevelBlocks = rootBlocks(article.blocks);
  const tools = [
    { type: "paragraph", name: "Párrafo", icon: Pilcrow },
    { type: "heading", name: "Subtítulo", icon: Heading2 },
    { type: "image", name: "Imagen", icon: Image },
    { type: "grid", name: "Cuadrícula", icon: LayoutGrid },
    { type: "quote", name: "Cita", icon: Quote },
    { type: "divider", name: "Separador", icon: Minus },
  ] as const;
  function palette(at: number | null) {
    return (
      <div className="ac-palette">
        {tools.map(({ type, name, icon: Icon }) => (
          <button
            key={type}
            onClick={() => {
              insertion.current = at;
              setInsertAt(null);
              if (type === "grid") setGridDialogOpen(true);
              else addBlock(type);
            }}
          >
            <Icon size={17} />
            {name}
          </button>
        ))}
      </div>
    );
  }
  function separator(at: number) {
    return (
      <div className="ac-gap">
        <button
          title="Insertar aquí"
          aria-label="Insertar aquí"
          onClick={() => setInsertAt(at)}
        >
          <Plus size={15} />
        </button>
      </div>
    );
  }
  function jump(id: string) {
    setIndexOpen(false);
    setActive(id);
    requestAnimationFrame(() => {
      const target = editorRef.current?.querySelector<HTMLElement>(
        '[data-block-id="' + CSS.escape(id) + '"]'
      );
      target?.scrollIntoView({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    });
  }
  const outline = (
    <div className="ac-outline">
      <button aria-current={active === "cover"} onClick={() => jump("cover")}>
        <span>00</span>Portada
      </button>
      {topLevelBlocks.map((b, i) => (
        <button
          key={b.id}
          aria-current={active === b.id}
          onClick={() => jump(b.id)}
        >
          <span>{String(i + 1).padStart(2, "0")}</span>
          <span>
            {b.type === "image"
              ? b.caption || "Imagen"
              : b.content.trim() || blockLabel(b)}
          </span>
        </button>
      ))}
    </div>
  );
  const meta = (
    <dl className="article-draft-meta">
      <div>
        <dt>Autoría</dt>
        <dd>
          {canPublish ? (
            <input
              className="article-draft-author"
              value={article.author}
              onChange={event => onChange({ author: event.target.value })}
              placeholder="Nombre del autor"
              aria-label="Autor"
              title="Se pone solo con el nombre de quien crea el artículo; Owner y Admin pueden cambiarlo"
            />
          ) : (
            article.author || "LIGHT"
          )}
        </dd>
      </div>
      <div>
        <dt>Lectura</dt>
        <dd className="article-draft-meta__row">
          {autoReading ? (
            <>
              <span
                className="reading-auto"
                title={`${words} palabras · ${WORDS_PER_MINUTE_LABEL}`}
              >
                {formatReadingTime(minutes)}
                <small>Automático · {words} palabras</small>
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    readingTimeAuto: false,
                    readingTime: formatReadingTime(minutes),
                  })
                }
              >
                Escribir a mano
              </button>
            </>
          ) : (
            <>
              <input
                value={article.readingTime}
                onChange={event =>
                  onChange({ readingTime: event.target.value })
                }
                aria-label="Tiempo de lectura"
                placeholder={formatReadingTime(minutes)}
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    readingTimeAuto: true,
                    readingTime: formatReadingTime(minutes),
                  })
                }
                title={`Calcular a partir de ${words} palabras`}
              >
                Automático · {minutes} min
              </button>
            </>
          )}
        </dd>
      </div>
      <div>
        <dt>Fecha</dt>
        <dd>
          <input
            type="date"
            value={article.date || ""}
            onChange={event => onChange({ date: event.target.value })}
            aria-label="Fecha"
          />
        </dd>
      </div>
    </dl>
  );

  const renderGrid = (grid: PageBlock) => {
    const split = Math.min(
      78,
      Math.max(22, grid.gridSplit || (grid.gridLayout === "left" ? 58 : 42))
    );
    return (
      <div className="draft-grid-shell">
        <p className="draft-grid-shell__hint">
          Elige un bloque para cada columna o arrástralo desde el artículo.
        </p>
        <div
          className={`draft-grid draft-grid--${grid.gridLayout || "left"}`}
          style={{ "--grid-split": `${split}%` } as CSSProperties}
        >
          <GridColumnEditor
            label="Izquierda"
            ids={grid.gridColumns?.left || []}
            blocks={article.blocks}
            gridId={grid.id}
            articleId={article.id}
            column="left"
            dragging={Boolean(draggedBlockId && draggedBlockId !== grid.id)}
            onDrop={placeInGrid}
            onRemove={removeFromGrid}
            onChange={updateBlock}
            onDragBlock={setDraggedBlockId}
          />
          <GridColumnEditor
            label="Derecha"
            ids={grid.gridColumns?.right || []}
            blocks={article.blocks}
            gridId={grid.id}
            articleId={article.id}
            column="right"
            dragging={Boolean(draggedBlockId && draggedBlockId !== grid.id)}
            onDrop={placeInGrid}
            onRemove={removeFromGrid}
            onChange={updateBlock}
            onDragBlock={setDraggedBlockId}
          />
        </div>
        <GridResizeHandle
          split={split}
          onResize={next => updateBlock(grid.id, { gridSplit: next })}
        />
      </div>
    );
  };

  return (
    <>
      <section
        ref={editorRef}
        className="article-draft-editor ac"
        aria-label="Editor de artículo"
        aria-busy={saving}
      >
        <header className="ac-top">
          <div className="ac-left">
            <button
              className="article-draft-back"
              onClick={leave}
              disabled={saving}
            >
              <ArrowLeft size={17} />
              Artículos
            </button>
            <span className="ac-state">
              {article.scheduledAt
                ? "Programado"
                : article.status === "published"
                  ? "Publicado"
                  : "Borrador"}
            </span>
            <span
              role="status"
              className="article-draft-save-state"
              title={history.status}
            >
              {saving
                ? "Guardando…"
                : history.status ||
                  (dirty
                    ? "Sin guardar"
                    : article.slug
                      ? "Todo guardado"
                      : "Nueva historia")}
            </span>
          </div>
          <div className="ac-actions">
            <button
              title="Historial"
              aria-label="Historial"
              onClick={() => history.setOpen(true)}
            >
              <History size={17} />
            </button>
            <button
              title="Vista previa"
              aria-label="Vista previa"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye size={17} />
              <span>Vista previa</span>
            </button>
            {article.status === "draft" && (
              <button
                disabled={saving}
                title="Guardar borrador (Ctrl+S)"
                aria-label="Guardar borrador"
                onClick={save}
              >
                <Save size={16} />
                <span>Guardar</span>
              </button>
            )}
            {article.status === "published" && canPublish && (
              <button
                disabled={saving}
                onClick={async () => {
                  if (
                    await ask({
                      title: "¿Despublicar este artículo?",
                      excerpt: article.title,
                      description:
                        "Dejará de estar visible para los lectores. Los cambios se guardarán como borrador.",
                      action: "Despublicar",
                    })
                  )
                    onWithdraw();
                }}
              >
                Despublicar
              </button>
            )}
            {canPublish && (
              <button
                disabled={saving}
                className="ac-solid"
                onClick={() => setPublishOpen(true)}
              >
                <Send size={15} />
                {article.scheduledAt
                  ? "Programación"
                  : article.status === "published"
                    ? "Actualizar"
                    : "Publicar"}
              </button>
            )}
          </div>
        </header>
        {(notice || history.recover || article.scheduledAt) && (
          <div className="ac-feedback" role="status">
            {notice ||
              (article.scheduledAt
                ? "Programado para " +
                  new Date(article.scheduledAt).toLocaleString("es-ES")
                : "Hay una copia local con cambios.")}
            {history.recover && (
              <>
                <button onClick={() => history.setOpen(true)}>
                  Ver historial
                </button>
                <button
                  aria-label="Ignorar copia"
                  onClick={() => history.setRecover(false)}
                >
                  <X size={16} />
                </button>
              </>
            )}
            {article.scheduledAt && (
              <button onClick={save}>Cancelar programación</button>
            )}
          </div>
        )}
        <div className="article-draft-layout" inert={saving}>
          <aside className="ac-sidebar">
            <div className="ac-side-top">
              <img src="/icon-192.png" alt="LIGHT" width={24} height={24} />
              <strong>Article Creator</strong>
            </div>
            <div className="ac-count">
              {words} palabras <span>·</span> {minutes} min de lectura
            </div>
            <h2>Añadir bloque</h2>
            <button className="ac-index-btn" onClick={() => setIndexOpen(true)}>
              <ListTree size={16} />
              Índice
            </button>
            {palette(null)}
            <div className="ac-desktop-index">
              <h2>
                Índice <span>{topLevelBlocks.length}</span>
              </h2>
              {outline}
            </div>
          </aside>
          <article className="article-draft-paper">
            <div
              className="article-draft-hero-split"
              data-block-id="cover"
              onFocus={() => setActive("cover")}
            >
              <div className="article-draft-hero-copy">
                <div className="ac-section">
                  <label>
                    <select
                      aria-label="Categoría"
                      value={article.category}
                      onChange={e =>
                        onChange(sectionChange(article, e.target.value))
                      }
                    >
                      {[...new Set([...categories, article.category])].map(
                        c => (
                          <option key={c}>{c}</option>
                        )
                      )}
                    </select>
                    <ChevronDown size={14} />
                  </label>
                  <input
                    className="article-draft-kicker"
                    value={article.eyebrow}
                    aria-label="Encabezado de la historia"
                    onChange={e => onChange(eyebrowChange(e.target.value))}
                    placeholder="Encabezado"
                  />
                </div>
                <AutoResizeTextarea
                  className="article-draft-title"
                  value={article.title}
                  onChange={event => onChange({ title: event.target.value })}
                  placeholder="Título de la historia"
                  aria-label="Título"
                  rows={1}
                />
                <AutoResizeTextarea
                  rows={1}
                  aria-label="Bajada"
                  className="article-draft-dek"
                  value={article.excerpt}
                  onChange={event => onChange({ excerpt: event.target.value })}
                  placeholder="La bajada o resumen de la historia..."
                />
                {meta}
              </div>
              <div className="article-draft-hero">
                <CreatorImage
                  articleId={article.id}
                  cover
                  src={article.image}
                  change={image => onChange({ image })}
                />
                <input
                  className="article-draft-caption"
                  value={article.imageCaption || ""}
                  onChange={event =>
                    onChange({ imageCaption: event.target.value })
                  }
                  placeholder="Pie de imagen · Crédito / fuente"
                />
              </div>
            </div>
            <AutoResizeTextarea
              className="article-draft-lead"
              value={article.lead}
              onChange={event => onChange({ lead: event.target.value })}
              placeholder="La frase de inicio que abre la historia y marca su ritmo."
              aria-label="Frase de inicio"
              rows={1}
            />
            <div className="article-draft-blocks">
              {topLevelBlocks.length === 0 && (
                <div className="article-draft-empty">
                  <p>La historia todavía no tiene cuerpo.</p>
                  <div>
                    <button type="button" onClick={() => addBlock("paragraph")}>
                      <Pilcrow size={14} /> Empezar con un párrafo
                    </button>
                    <button type="button" onClick={() => addBlock("image")}>
                      <Image size={14} /> Añadir imagen
                    </button>
                  </div>
                </div>
              )}
              {topLevelBlocks.map((block, index) => (
                <div key={block.id} onFocus={() => setActive(block.id)}>
                  {separator(article.blocks.indexOf(block))}
                  <div
                    className={`draft-content-block draft-content-block--${block.type}${block.type === "image" ? ` draft-content-block--image-${block.imageAlign || "full"}` : ""}${draggedBlockId === block.id ? " is-dragging" : ""}`}
                    key={block.id}
                    data-block-id={block.id}
                    onDragEnd={() => setDraggedBlockId(null)}
                  >
                    <div className="draft-content-block__tools">
                      <span
                        title="Arrastrar a una cuadrícula"
                        draggable={block.type !== "grid"}
                        onDragStart={() => setDraggedBlockId(block.id)}
                      >
                        {blockLabel(block)}
                      </span>
                      <button
                        onClick={() => moveBlock(block.id, -1)}
                        title="Subir"
                        disabled={index === 0}
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        onClick={() => moveBlock(block.id, 1)}
                        title="Bajar"
                        disabled={index === topLevelBlocks.length - 1}
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        onClick={() => duplicateBlock(block)}
                        title="Duplicar"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        onClick={() => removeBlock(block)}
                        title="Eliminar"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    {block.type === "grid" ? (
                      renderGrid(block)
                    ) : block.type === "image" ? (
                      <>
                        <CreatorImage
                          articleId={article.id}
                          src={block.content}
                          change={content => updateBlock(block.id, { content })}
                        />
                        <div
                          className="draft-image-alignment"
                          aria-label="Alineación de imagen"
                        >
                          <span>Alinear</span>
                          <button
                            className={
                              block.imageAlign === "left" ? "is-active" : ""
                            }
                            onClick={() =>
                              updateBlock(block.id, { imageAlign: "left" })
                            }
                            title="Izquierda"
                          >
                            <AlignLeft size={14} />
                            <span>Izq.</span>
                          </button>
                          <button
                            className={
                              !block.imageAlign || block.imageAlign === "full"
                                ? "is-active"
                                : ""
                            }
                            onClick={() =>
                              updateBlock(block.id, { imageAlign: "full" })
                            }
                            title="Ancho completo"
                          >
                            <AlignCenter size={14} />
                            <span>Centro</span>
                          </button>
                          <button
                            className={
                              block.imageAlign === "right" ? "is-active" : ""
                            }
                            onClick={() =>
                              updateBlock(block.id, { imageAlign: "right" })
                            }
                            title="Derecha"
                          >
                            <AlignRight size={14} />
                            <span>Der.</span>
                          </button>
                        </div>
                        <input
                          value={block.caption || ""}
                          onChange={event =>
                            updateBlock(block.id, {
                              caption: event.target.value,
                            })
                          }
                          placeholder="Pie de imagen · Crédito / fuente"
                          aria-label="Pie de imagen"
                        />
                      </>
                    ) : block.type === "divider" ? (
                      <hr />
                    ) : (
                      <RichBlock
                        block={block}
                        change={patch => updateBlock(block.id, patch)}
                        label={`Contenido ${blockLabel(block)}`}
                        placeholder={placeholders[block.type]}
                      />
                    )}
                  </div>
                </div>
              ))}
              {separator(article.blocks.length)}
            </div>
          </article>
        </div>
        {indexOpen && (
          <CreatorDialog title="Índice" close={() => setIndexOpen(false)}>
            {outline}
          </CreatorDialog>
        )}
        {insertAt !== null && (
          <CreatorDialog title="Insertar aquí" close={() => setInsertAt(null)}>
            {palette(insertAt)}
          </CreatorDialog>
        )}
        {history.open && (
          <HistoryDialog
            history={history}
            restore={value => {
              setRemoved(null);
              onChange({
                ...revisionContent(value),
                author: canPublish ? value.author : article.author,
              });
            }}
          />
        )}
        {publishOpen && (
          <PublishDialog
            article={article}
            close={() => setPublishOpen(false)}
            submit={date => {
              setPublishOpen(false);
              onPublish(date);
            }}
          />
        )}
        {gridDialogOpen && (
          <CreatorDialog
            title="Cuadrícula editorial"
            close={() => setGridDialogOpen(false)}
          >
            <p>Elige qué columna tendrá más espacio.</p>
            <div className="grid-dialog__options">
              <button autoFocus onClick={() => createGrid("left")}>
                <span className="grid-option-preview grid-option-preview--left">
                  <i />
                  <i />
                </span>
                <strong>Izquierda</strong>
                <small>58 % a la izquierda</small>
              </button>
              <button onClick={() => createGrid("right")}>
                <span className="grid-option-preview grid-option-preview--right">
                  <i />
                  <i />
                </span>
                <strong>Derecha</strong>
                <small>58 % a la derecha</small>
              </button>
            </div>
          </CreatorDialog>
        )}
        {removed && (
          <div className="ac-undo" role="status">
            <span>Bloque eliminado</span>
            <button type="button" disabled={saving} onClick={undoRemoval}>
              Deshacer
            </button>
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => setRemoved(null)}
            >
              <X size={15} />
            </button>
          </div>
        )}
      </section>
      {confirmation}
      {previewOpen && (
        <CleanArticlePreview
          article={
            autoReading
              ? { ...article, readingTime: formatReadingTime(minutes) }
              : article
          }
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </>
  );
}

function GridResizeHandle({
  split,
  onResize,
}: {
  split: number;
  onResize: (value: number) => void;
}) {
  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    const shell = event.currentTarget.parentElement;
    if (!shell) return;
    const move = (moveEvent: PointerEvent | globalThis.PointerEvent) => {
      const rect = shell.getBoundingClientRect();
      const next = Math.round(
        Math.min(
          78,
          Math.max(22, ((moveEvent.clientX - rect.left) / rect.width) * 100)
        )
      );
      onResize(next);
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop, { once: true });
  };
  return (
    <button
      className="draft-grid__resize"
      style={{ left: `calc(${split}% - 9px)` }}
      type="button"
      onPointerDown={handlePointerDown}
      aria-label={`Redimensionar cuadrícula (${split}%)`}
      title={`${split}% / ${100 - split}%`}
    >
      <span />
    </button>
  );
}

function GridColumnEditor({
  articleId,
  label,
  ids,
  blocks,
  gridId,
  column,
  dragging,
  onDrop,
  onRemove,
  onChange,
  onDragBlock,
}: {
  label: string;
  ids: string[];
  blocks: PageBlock[];
  articleId: string;
  gridId: string;
  column: GridColumn;
  dragging: boolean;
  onDrop: (gridId: string, column: GridColumn, blockId?: string) => void;
  onRemove: (id: string) => void;
  onChange: (id: string, patch: Partial<PageBlock>) => void;
  onDragBlock: (id: string) => void;
}) {
  const available = rootBlocks(blocks).filter(block => block.type !== "grid");
  const allowDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.classList.add("is-drag-over");
  };
  const stopDrag = (event: DragEvent<HTMLDivElement>) =>
    event.currentTarget.classList.remove("is-drag-over");
  return (
    <div
      className={`draft-grid__column${dragging ? " is-drop-ready" : ""}`}
      onDragOver={allowDrop}
      onDragLeave={stopDrag}
      onDrop={event => {
        event.preventDefault();
        stopDrag(event);
        onDrop(gridId, column);
      }}
    >
      <div className="draft-grid__column-head">
        <span>{label}</span>
        <small>
          {ids.length
            ? `${ids.length} bloque${ids.length === 1 ? "" : "s"}`
            : "Arrastra aquí"}
        </small>
      </div>
      <select
        className="ac-grid-picker"
        value=""
        disabled={!available.length}
        aria-label={"Mover bloque a la columna " + label.toLowerCase()}
        onChange={e => onDrop(gridId, column, e.target.value)}
      >
        <option disabled value="">
          {available.length ? "+ Mover bloque aquí" : "Sin bloques disponibles"}
        </option>
        {available.map((b, i) => (
          <option key={b.id} value={b.id}>
            {i + 1} · {blockLabel(b)} ·{" "}
            {(b.type === "image" ? b.caption : b.content)?.slice(0, 44) ||
              "Sin contenido"}
          </option>
        ))}
      </select>
      {ids.map(id => {
        const block = blocks.find(item => item.id === id);
        if (!block) return null;
        return (
          <div className="draft-grid__item" key={id}>
            <span
              title="Arrastrar a una cuadrícula"
              draggable={block.type !== "grid"}
              onDragStart={() => onDragBlock(block.id)}
            >
              {blockLabel(block)}
            </span>
            <button
              onClick={() => onRemove(id)}
              title="Sacar de la cuadrícula"
              aria-label="Sacar de la cuadrícula"
            >
              ×
            </button>
            {block.type === "image" ? (
              <CreatorImage
                articleId={articleId}
                src={block.content}
                change={url => onChange(id, { content: url })}
              />
            ) : block.type === "paragraph" ||
              block.type === "heading" ||
              block.type === "quote" ? (
              <RichBlock
                block={block}
                label={blockLabel(block)}
                placeholder={placeholders[block.type]}
                change={patch => onChange(id, patch)}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
