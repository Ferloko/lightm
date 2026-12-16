import { useEffect, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";

/** Secciones en las que puede vivir un artículo. Los de Living salen en su propio bloque de la hoja Living, separados de la guía de lugares. */
const categories = ["Moda", "Belleza", "Eventos", "Living"];
export default function ArticleCategoryDialog({ onClose, onCreate }: { onClose: () => void; onCreate: (category: string) => void }) {
  const [category, setCategory] = useState("Moda");
  useEffect(() => { const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [onClose]);
  return <div className="article-category-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="article-category-dialog" role="dialog" aria-modal="true" aria-labelledby="new-page-category-title"><button className="article-category-dialog__close" onClick={onClose} aria-label="Cerrar"><X size={18} /></button><p className="eyebrow">LIGHT / Nuevo artículo</p><h2 id="new-page-category-title">¿En qué sección<br /><em>vivirá?</em></h2><p>Elige la categoría antes de abrir la vista previa editorial. Doble clic para crearlo directamente.</p><div className="article-category-options">{categories.map((item) => <button key={item} type="button" className={category === item ? "is-active" : ""} aria-pressed={category === item} onClick={() => setCategory(item)} onDoubleClick={() => onCreate(item)}><span>{item}</span>{category === item && <ArrowUpRight size={16} />}</button>)}</div><button className="admin-primary" autoFocus onClick={() => onCreate(category)}>Crear artículo en {category} <ArrowUpRight size={15} /></button></section></div>;
}
