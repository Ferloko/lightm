import SponsorSlot from "@/components/SponsorSlot";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "wouter";
import FrontHero from "@/components/FrontHero";
import { Latest, StoryCard, Voices } from "@/components/FrontStories";
import { useArchivePlacements } from "@/lib/archivePlacements";
import { useHomepageVoices } from "@/lib/homepageVoices";
import { useHomepageFeature } from "@/lib/homepageContent";
import { useMagazineEditions } from "@/lib/magazineCatalog";
import { homeLayout } from "@/lib/homeLayout";
import { FrontLayout, Newsletter } from "@/components/FrontLayout";
import { usePublishedStories } from "@/hooks/usePublishedStories";

function Issues() {
  const [catalog, loading] = useMagazineEditions();
  const rail = useRef<HTMLDivElement>(null);
  const [arrows, setArrows] = useState({ left: false, right: false });
  useEffect(() => {
    const list = rail.current;
    if (!list) return;
    const update = () =>
      setArrows({ left: list.scrollLeft > 1, right: list.scrollLeft + list.clientWidth < list.scrollWidth - 1 });
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener("scroll", update);
    update();
    return () => {
      observer.disconnect();
      list.removeEventListener("scroll", update);
    };
  }, [catalog, loading]);
  const scroll = (direction: number) => {
    const list = rail.current;
    if (list) list.scrollBy({ left: direction * list.clientWidth * 0.8, behavior: "smooth" });
  };
  if (loading || !catalog.length) return null;
  return (
    <section className="front-block front-issues" id="ediciones">
      <div className="front-heading">
        <h2>La revista</h2>
        {(arrows.left || arrows.right) && (
          <div>
            <button
              type="button"
              aria-label="Desplazar a la izquierda"
              disabled={!arrows.left}
              onClick={() => scroll(-1)}
            >
              <ArrowLeft size={20} />
            </button>
            <button
              type="button"
              aria-label="Desplazar a la derecha"
              disabled={!arrows.right}
              onClick={() => scroll(1)}
            >
              <ArrowRight size={20} />
            </button>
          </div>
        )}
      </div>
      <div className="front-shelf" ref={rail} data-count={catalog.length}>
        {catalog.map(issue => (
          <Link key={issue.number} href={`/revista/${issue.number}`}>
            {issue.coverImage ? <img src={issue.coverImage} alt="" loading="lazy" /> : <span>LIGHT</span>}
            <h3>{issue.title}</h3>
            <p>{issue.date}</p>
          </Link>
        ))}
      </div>
      <Link className="front-catalog" href="/sobre-moda">
        Ver todas las ediciones
      </Link>
    </section>
  );
}

export default function Home() {
  const { articles, loading } = usePublishedStories();
  const [subscribed, setSubscribed] = useState(false);
  const [placements, placing] = useArchivePlacements();
  const [feature] = useHomepageFeature();
  const [voices] = useHomepageVoices();
  const { heroes, lead, stories, categories } = homeLayout(articles, placements);
  const newsletter = { subscribed, onSuccess: () => setSubscribed(true) };
  const busy = loading || placing;
  return (
    <FrontLayout>
      {busy ? (
        <div className="front-cover sk" aria-label="Cargando portada" aria-busy="true" />
      ) : (
        <FrontHero articles={heroes} />
      )}
      <Newsletter {...newsletter} />
      {!busy && <Latest feature={feature} lead={lead} stories={stories} />}
      <Issues />
      {!busy && !categories.length && <SponsorSlot area="home" />}
      {categories.map(({ label, stories }, index) => (
        <div key={label}>
          <section className="front-block front-category" id={label.toLowerCase()}>
            <div className="front-heading">
              <h2>{label}</h2>
              <Link href={`/${label.toLowerCase()}`}>
                Ver sección <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className="front-row">
              {stories.map(article => (
                <StoryCard key={article.id} article={article} />
              ))}
            </div>
          </section>
          {index === 0 && <SponsorSlot area="home" />}
          {index === Math.min(1, categories.length - 1) && <Voices voices={voices} />}
        </div>
      ))}
      {!categories.length && !busy && <Voices voices={voices} />}
      <Newsletter bottom {...newsletter} />
    </FrontLayout>
  );
}
