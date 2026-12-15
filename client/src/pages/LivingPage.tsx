import { usePageBanner } from "@/lib/pageBanners";
import HeroText from "@/components/HeroText";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useHashLocation } from "wouter/use-hash-location";
import { Link } from "wouter";
import { SiteFooter } from "@/components/EditorialPageLayout";
import LivingHeader from "@/components/LivingHeader";
import { GuideImage, LivingReview } from "@/components/LivingCards";
import { arrangeLivingGuide, livingAnchor, useLivingGuide } from "@/lib/living";
import { fetchPublishedArticleSummaries, type EditorialArticle } from "@/lib/editorial";

/* LIGHT Living — The Guide: los mejores lugares de la ciudad, por categorías que el equipo crea
   en Dashboard → Living (site_settings: public:living-guide). Los artículos de la categoría Living
   salen aparte, en “Historias de Living”: no se mezclan con la guía. */

export default function LivingPage() {
  const banner = usePageBanner("living");
  const [hash] = useHashLocation();
  const [guide] = useLivingGuide();
  const sections = arrangeLivingGuide(guide);
  const [stories, setStories] = useState<EditorialArticle[]>([]);
  useEffect(() => { let active = true; void fetchPublishedArticleSummaries().then((items) => { if (active) setStories(items.filter((article) => article.category === "Living")); }); return () => { active = false; }; }, []);
  // Los enlaces de las fichas conservan el filtro al volver a la guía.
  const selected = sections.find(section => livingAnchor(section.category) === hash.slice(1));
  const onlyStories = hash === "/historias" && stories.length > 0;
  const filter = onlyStories ? "historias" : selected ? livingAnchor(selected.category) : "guia";
  const visible = onlyStories ? [] : selected ? [selected] : sections;
  const reviews = visible.flatMap(({ category, cover, items }) =>
    (cover ? [cover, ...items] : items).map(item => ({ category, item }))
  );
  const hasDetailed = visible.some(section => section.category.format === "resort");
  const filters = [
    ["guia", "Todo"],
    ...sections.map(({ category }) => [livingAnchor(category), category.label]),
    ...(stories.length ? [["historias", "Historias"]] : []),
  ];
  useEffect(() => {
    if (hash === "/" + filter) document.getElementById(filter)?.scrollIntoView({ block: "start" });
  }, [hash, filter]);
  const names = sections.map((section) => section.category.label.toLowerCase());
  const dek = names.length ? `${names.length > 1 ? `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}` : names[0]} seleccionados y puntuados por el equipo de LIGHT.` : "Lugares seleccionados y puntuados por el equipo de LIGHT.";

  return <div className="site-shell living-page living-guide">
    <LivingHeader />
    <main>
      <section className="lg-hero">
        <div className="lg-hero__media" data-edit-field="image"><GuideImage src={banner.image} position={banner.position} alt="LIGHT Living, la guía de la ciudad" /></div>
        <div className="lg-hero__copy">
          <p className="lg-hero__kicker" data-edit-field="kicker">{banner.kicker}</p>
          <h1 data-edit-field="title"><HeroText value={banner.title} /></h1>
          <p className="lg-hero__dek" data-edit-field="dek">{banner.dek || `${dek.charAt(0).toUpperCase() + dek.slice(1)} Pocos lugares, elegidos con calma.`}</p>
          {sections.length > 0 && <a href="#guia" className="lg-hero__explore">Explorar la guía <ArrowDown size={15} /></a>}
        </div>
      </section>

      {filters.length > 1 && <nav className="lg-filter" aria-label="Filtrar la guía">
        <span>La guía</span>
        {filters.map(([id, label]) => <button type="button" key={id} className={filter === id ? "is-active" : ""} aria-pressed={filter === id} onClick={() => {
          if (hash === "/" + id) document.getElementById(id)?.scrollIntoView({ block: "start" });
          else window.location.hash = id;
        }}>{label}</button>)}
      </nav>}

      {!onlyStories && <section className="lg-reviews" id={filter} aria-label={selected?.category.label || "Reseñas de Living"}>
        {selected && <h2>{selected.category.title || selected.category.label}</h2>}
        {reviews.length > 0 ?
          <div className="lg-grid">
            {reviews.map(({ item, category }) => <LivingReview key={item.id} item={item} category={category} />)}
          </div> :
          <h2>La guía se está <em>preparando.</em></h2>}
      </section>}

      {stories.length > 0 && !selected && <section className="lg-section lgd-more" id="historias">
        <header className="lg-section__head"><p className="eyebrow">Historias de Living</p><h2>Para leer <em>con calma.</em></h2><Link className="lg-link" href="/archivo">Todo el archivo <ArrowUpRight size={14} /></Link></header>
        <div className="lgd-more__grid">{stories.map((article) => <Link className="lgd-mini" href={`/historias/${article.slug || article.id}`} key={article.id}>
          <span className="lgd-mini__media"><GuideImage src={article.image} alt="" /></span>
          <span className="lg-meta">{[article.author && `Por ${article.author}`, article.readingTime].filter(Boolean).join(" · ")}</span>
          <strong>{article.title}</strong>
          <span className="lgd-mini__foot"><span className="lg-meta">{article.excerpt}</span><ArrowUpRight size={16} strokeWidth={1.4} /></span>
        </Link>)}</div>
      </section>}

      {hasDetailed && <section className="lg-method">
        <div><p className="eyebrow">Cómo puntuamos</p><h2>Cinco marcas, <em>cuatro preguntas.</em></h2></div>
        <ol>{[["Servicio", "¿Te anticipan sin invadirte?"], ["Diseño", "¿El espacio tiene una idea, o solo decoración?"], ["Experiencia", "¿Recordarás algo concreto dentro de un año?"], ["Valor", "¿Lo que pagas corresponde a lo que vives?"]].map(([title, question], index) => <li key={title}><span>{String(index + 1).padStart(2, "0")}</span><strong>{title}</strong><p>{question}</p></li>)}</ol>
        <p className="lg-method__note">En las reseñas con cuatro criterios, la nota es la media de las cuatro valoraciones. Las demás tienen una nota global sobre cinco.</p>
      </section>}
    </main>
    <SiteFooter />
  </div>;
}
