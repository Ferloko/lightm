import type { CSSProperties, ReactNode } from "react";
import { safeImageUrl } from "@/lib/utils";
import { Link } from "wouter";
import { livingHref, livingScoreOf, isLivingPick, type GuideReview, type LivingItem } from "@/lib/living";

/* Piezas de la guía Living. Las usa la página pública y la vista previa del Dashboard. */

export const fmtScore = (value: number) => value.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Cinco marcas LIGHT, rellenas hasta la nota (con medias marcas). */
export function Rating({ value, size = "md" }: { value: number; size?: "sm" | "md" | "lg" }) {
  return <span className={`living-rating living-rating--${size}`} aria-label={`${fmtScore(value)} sobre 5`}><strong>{fmtScore(value)}</strong><span className="living-rating__marks" aria-hidden="true">{[1, 2, 3, 4, 5].map((mark) => <i key={mark} style={{ "--fill": `${Math.max(0, Math.min(1, value - mark + 1)) * 100}%` } as CSSProperties} />)}</span></span>;
}
export const Price = ({ level }: { level: number }) => <span className="living-price" aria-label={`Precio ${level} de 4`}>{[1, 2, 3, 4].map((step) => <b key={step} className={step <= level ? "is-on" : ""}>$</b>)}</span>;
export function GuideImage({ src, alt = "", position }: { src: string; alt?: string; position?: string }) {
  if (!src) return null;
  return <img src={src} alt={alt} loading="lazy" style={position ? { objectPosition: position } : undefined} onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />;
}
export const livingMeta = (...parts: string[]) => parts.filter(Boolean).join(" · ");
/** Enlace a la hoja del elemento (desactivado en la vista previa del Dashboard). */
function ItemLink({ item, linked, className, children, label }: { item: LivingItem; linked: boolean; className?: string; children: ReactNode; label?: string }) {
  return linked ? <Link className={className} href={livingHref(item)} aria-label={label}>{children}</Link> : <span className={className}>{children}</span>;
}
/** detailLabel: el “dato estrella” que define cada categoría (Ideal para, Qué pedir, Servicio estrella…). */
type CardProps = { item: LivingItem; linked?: boolean; detailLabel?: string };

export function LivingReview({ item, category, rank }: GuideReview & { rank?: number }) {
  const image = safeImageUrl(item.image);
  return <Link className="guide-card" href={livingHref(item)}>
    {rank && <span className="guide-index">{String(rank).padStart(2, "0")}</span>}
    <div className="guide-photo">
      {image ? <GuideImage src={image} /> : <span>LIGHT</span>}
      {isLivingPick(category, item) && <b className="guide-pick">LIGHT Pick</b>}
    </div>
    <div className="guide-copy">
      <span>{livingMeta(category.singular, item.place)}</span>
      <h3>{item.name}</h3>
      {item.verdict && <p>{item.verdict}</p>}
    </div>
    <div className="guide-rating">
      <span><strong>{fmtScore(livingScoreOf(item))}</strong> / 5</span>
      <span aria-label={`Precio ${item.price} de 4`}>{"$".repeat(item.price)}</span>
    </div>
  </Link>;
}

export function LivingNight({ item, linked = true }: CardProps) {
  return <article className="lg-night" id={item.id}>
    <ItemLink item={item} linked={linked} className="lg-night__media" label={`Abrir ${item.name}`}><GuideImage src={item.image} alt="" />{item.date && <span className="lg-night__date">{item.date}</span>}</ItemLink>
    <div className="lg-night__body"><p className="lg-meta">{item.category}</p><h3><ItemLink item={item} linked={linked}>{item.name || "Nombre del evento"}</ItemLink></h3><p>{item.verdict}</p><div className="lg-night__foot"><Rating value={item.score} size="sm" /><span className={`lg-status lg-status--${item.status === "Abierto" ? "open" : item.status === "Lista de espera" ? "wait" : "few"}`}>{item.status}</span></div></div>
  </article>;
}
