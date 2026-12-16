import SponsorSlot from "@/components/SponsorSlot";
import { useEffect } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useHashLocation } from "wouter/use-hash-location";
import { Link } from "wouter";
import { FrontLayout } from "@/components/FrontLayout";
import LivingHeader from "@/components/LivingHeader";
import { GuideImage, LivingReview } from "@/components/LivingCards";
import { usePublishedStories } from "@/hooks/usePublishedStories";
import { useStoryMetadata } from "@/hooks/useStoryMetadata";
import { newestFirst } from "@/lib/homeLayout";
import { arrangeLivingGuide, livingAnchor, livingReviews, useLivingGuide } from "@/lib/living";
import { safeImageUrl } from "@/lib/utils";
import "@/styles/guide.css";

export default function LivingPage() {
  const [hash] = useHashLocation();
  const [guide, loading] = useLivingGuide();
  const { articles } = usePublishedStories();
  const stories = newestFirst(articles.filter(article => article.category === "Living"));
  const sections = arrangeLivingGuide(guide);
  const picks = livingReviews(guide, "picks", false);
  const [requested, order] = hash.slice(1).split("/");
  const ranked = order === "ranking";
  const selected = sections.find(section => livingAnchor(section.category) === requested);
  const filter = (selected || requested === "picks") ? requested : "guia";
  const reviews = livingReviews(guide, filter, ranked);
  const filters = [
    ["guia", "Todo"],
    ...sections.map(({ category }) => [livingAnchor(category), category.label]),
    ...(picks.length || filter === "picks" ? [["picks", "LIGHT Picks"]] : []),
  ];
  const anchor = (id: string) => ranked ? id + "/ranking" : id;
  const allStories = requested === "historias";
  const target = allStories ? "historias" : anchor(filter);
  useEffect(() => {
    if (!loading && hash === "/" + target) document.getElementById(target)?.scrollIntoView({ block: "start" });
  }, [hash, target, loading, allStories && stories.length]);
  useStoryMetadata({
    title: "Living", path: "/living", type: "website",
    image: safeImageUrl(picks[0]?.item.image) || "/og-image.jpg",
    description: "Descubre los lugares que visita LIGHT. Lee las reseñas y consulta la selección de la redacción.",
  });

  return <FrontLayout>
    {loading ? <p className="front-block" role="status">Cargando la guía…</p> : <>
      <LivingHeader pick={picks[0]} />
      <section className="front-block guide" id={anchor(filter)} aria-labelledby="guide-heading">
        <div className="guide-bar">
          <h2 id="guide-heading">La guía</h2>
          <label className="guide-order">
            <select aria-label="Ordenar reseñas" value={ranked ? "ranking" : "recientes"}
              onChange={event => { window.location.hash = filter + (event.target.value === "ranking" ? "/ranking" : ""); }}>
              <option value="recientes">Más recientes</option>
              <option value="ranking">Mejor valorados</option>
            </select>
            <ChevronDown aria-hidden="true" size={16} />
          </label>
          <nav aria-label="Filtrar la guía">
            {filters.map(([id, label]) => <a key={id} href={`#${anchor(id)}`} aria-current={filter === id ? "true" : undefined}>{label}</a>)}
          </nav>
        </div>
        {selected?.category.title && <p className="guide-dek">{selected.category.title}</p>}
        <div aria-live="polite">
          {reviews.length ? <ol className={ranked ? "guide-ranking" : "guide-grid"}>
            {reviews.map(({ item, category }, index) => <li key={item.id}>
              <LivingReview item={item} category={category} rank={ranked ? index + 1 : undefined} />
            </li>)}
          </ol> : <p>{filter === "picks" ? "Aún no hay LIGHT Picks." : "Estamos preparando las primeras reseñas."}</p>}
        </div>
        {!!reviews.length && <details className="guide-method">
          <summary>Cómo puntuamos</summary>
          <p>Las notas van de 0 a 5. En las reseñas detalladas promediamos servicio, diseño, experiencia y valor. Las demás reciben una nota global. La redacción elige los LIGHT Picks independientemente de la puntuación.</p>
        </details>}
      </section>

      <SponsorSlot area="living" />
      {!!stories.length && <section id="historias" className="front-block guide-stories">
        <div className="front-heading">
          <h2>Historias de Living</h2>
          {stories.length > 3 && !allStories && <a href="#historias">Ver todas <ArrowUpRight size={16} /></a>}
        </div>
        <div className="guide-grid">{(allStories ? stories : stories.slice(0, 3)).map(article =>
          <Link key={article.id} href={`/historias/${article.slug || article.id}`}>
            <div className="guide-photo"><GuideImage src={safeImageUrl(article.image)} /></div>
            <h3>{article.title}</h3>
          </Link>)}
        </div>
      </section>}

      {!!sections.length && <nav className="guide-tiles" aria-label="Explorar categorías">
        {sections.map(({ category, cover, items }) => {
          const image = safeImageUrl(cover?.image) || items.map(item => safeImageUrl(item.image)).find(Boolean);
          return <a key={category.id} href={`#${anchor(livingAnchor(category))}`}>
            {image && <GuideImage src={image} />}<span>{category.label}</span>
          </a>;
        })}
      </nav>}
    </>}
  </FrontLayout>;
}
