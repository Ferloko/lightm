import { FrontLayout } from "@/components/FrontLayout";
import { ArrowLeft, ArrowUpRight, X } from "lucide-react";
import { ImageUrlFrame, InlineText } from "@/components/InlineEditing";
import { useState } from "react";
import { useRunwayCategories, type RunwayBrand, type RunwayCategory } from "@/lib/runway";
import { Link, useRoute } from "wouter";
import { runwaySlug, useRunwayDirectory } from "@/hooks/useRunwayDirectory";
import { PageSkeleton } from "@/components/EditorialSkeleton";
import { Missing } from "@/components/Publication";

/** El contenido de la hoja de una firma: lo usan la página pública y la vista previa del Dashboard. */
export function BrandView({ brand, category, edit }: { brand: RunwayBrand; category: RunwayCategory | null; edit?: (patch: Partial<RunwayBrand>) => void }) {
  /** En el editor del Dashboard cada texto se escribe encima. */
  const text = (key: "brand" | "deck" | "text" | "city" | "season", placeholder: string, multiline = false) => edit ? <InlineText multiline={multiline} value={brand[key]} onChange={(value) => edit({ [key]: value })} placeholder={placeholder} ariaLabel={placeholder} /> : brand[key];
  const [tag, setTag] = useState("");
  const addTag = () => { const next = tag.split(",").map((item) => item.trim()).filter((item) => item && !brand.tags.some((current) => current.toLowerCase() === item.toLowerCase())); if (next.length && edit) edit({ tags: [...brand.tags, ...next] }); setTag(""); };
  return <main><section className="brand-hero"><div className="brand-hero__copy"><Link className="brand-back" href="/runway"><ArrowLeft size={15} /> {edit ? text("season", "Temporada") : brand.season}</Link><p className="eyebrow">{[category?.label, brand.city, brand.brand].filter(Boolean).join(" / ")}</p><h1>{text("brand", "Nombre de la firma", true)}</h1><p className="brand-dek">{text("deck", "Una frase que resume la colección.", true)}</p><div className="brand-tags">{brand.tags.map((item) => <span key={item}>{item}{edit && <button type="button" className="brand-tags__remove" onClick={() => edit({ tags: brand.tags.filter((current) => current !== item) })} aria-label={`Quitar ${item}`}><X size={10} /></button>}</span>)}{edit && <input className="brand-tags__add" value={tag} onChange={(event) => setTag(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === ",") { event.preventDefault(); addTag(); } }} onBlur={addTag} placeholder="+ etiqueta" aria-label="Añadir etiqueta" />}</div></div><div className="brand-hero__image">{edit ? <ImageUrlFrame className="brand-edit-image" src={brand.image} onChange={(image) => edit({ image })} emptyLabel="Haz clic para añadir la foto de pasarela (vertical, 3:4)" /> : brand.image ? <img src={brand.image} alt={`Pasarela de ${brand.brand}`} /> : <span className="brand-hero__empty">Añade una imagen</span>}<span>RUNWAY / 06</span></div></section><section className="brand-editorial"><div className="brand-editorial__intro"><p className="eyebrow">La mirada LIGHT</p><p>{text("text", "Qué propone la colección, cómo se mueve, qué la hace distinta.", true)}</p></div><div className="brand-editorial__facts"><span>Marca</span><strong>{brand.brand}</strong><span>Ciudad</span><strong>{text("city", "Paris")}</strong><span>Temporada</span><strong>{text("season", "Spring 2027 Ready-to-Wear")}</strong>{category && <><span>Categoría</span><strong>{category.label}</strong></>}</div></section><section className="brand-next"><Link href="/runway"><span>Explorar todas las marcas</span><ArrowUpRight size={18} /></Link></section></main>;
}

export default function BrandPage() {
  const [, params] = useRoute("/runway/:brand");
  const { brands, loading } = useRunwayDirectory();
  const [categories] = useRunwayCategories();
  const brand = params?.brand ? brands.find((item) => runwaySlug(item) === params.brand) : undefined;
  const category = categories.find(item => item.id === brand?.categoryId);
  return <FrontLayout>
    {loading ? <PageSkeleton label="Cargando marca" /> : !brand ? <Missing title="Esta marca aún no está en el archivo." href="/runway" label="Volver a Runway" /> :
      <article className="front-block press-brand">
        <div className="press-portrait">{brand.image && <img src={brand.image} alt={`Pasarela de ${brand.brand}`} />}</div>
        <div>
          <Link href="/runway" className="front-read"><ArrowLeft size={15} /> Runway</Link>
          <p>{[category?.label, brand.season, brand.city].filter(Boolean).join(" · ")}</p>
          <h1>{brand.brand}</h1>
          {brand.deck && <p className="press-standfirst">{brand.deck}</p>}
          {brand.text && <div className="press-brand-copy"><h2>La mirada LIGHT</h2><p>{brand.text}</p></div>}
          {brand.tags.length > 0 && <p className="press-tags">{brand.tags.join(" / ")}</p>}
          <Link href="/runway" className="front-read">Explorar todas las marcas <ArrowUpRight size={16} /></Link>
        </div>
      </article>}
  </FrontLayout>;
}
