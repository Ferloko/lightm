import SponsorSlot from "@/components/SponsorSlot";
import { useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { FrontLayout, Newsletter } from "@/components/FrontLayout";
import { usePublishedStories } from "@/hooks/usePublishedStories";
import { useStoryMetadata } from "@/hooks/useStoryMetadata";
import type { EditorialArticle } from "@/lib/editorial";
import { newestFirst, publicationDate } from "@/lib/homeLayout";
import { bannerFor, bannerPages, useBannerOverrides } from "@/lib/pageBanners";
import { safeImageUrl } from "@/lib/utils";
import "@/styles/latest.css";

const batchSize = 6;
const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});
const sections = bannerPages.filter(page => page.group === "Secciones" ||
  ["archivo", "sobre-moda", "masthead"].includes(page.key));

function LatestStory({ article }: { article: EditorialArticle }) {
  const date = new Date(publicationDate(article));
  const image = safeImageUrl(article.image);
  const excerpt = article.excerpt?.trim() || article.lead?.trim();
  return <article>
    <Link href={`/historias/${article.slug || article.id}`} className="latest-row">
      <div className="latest-photo">
        {image ? <img src={image} alt="" loading="lazy" /> : <span>LIGHT</span>}
      </div>
      <div className="latest-copy">
        <span>{article.category}</span>
        <h2>{article.title || "Sin título"}</h2>
        {excerpt && <p>{excerpt}</p>}
        <footer>
          {Number.isFinite(date.getTime()) && <time dateTime={date.toISOString()}>{dateFormat.format(date)}</time>}
          {article.author && <span>{article.author}</span>}
        </footer>
      </div>
    </Link>
  </article>;
}

function SectionGrid() {
  const [overrides, loading] = useBannerOverrides();
  return <nav className="latest-grid" aria-label="Explora las secciones">
    {sections.map(page => {
      const banner = bannerFor(page.key, overrides);
      return <Link href={page.path} key={page.key}>
        {(!loading || overrides[page.key]) && <img src={banner.image} alt="" loading="lazy" style={{ objectPosition: banner.position }} />}
        <span>{page.label}</span>
      </Link>;
    })}
  </nav>;
}

export default function LatestPage() {
  const { articles, loading } = usePublishedStories();
  const stories = useMemo(() => newestFirst(articles), [articles]);
  const [count, setCount] = useState(batchSize);
  const [subscribed, setSubscribed] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  useStoryMetadata({
    title: "Lo último", path: "/latest", image: "/og-image.jpg", type: "website",
    description: "Las últimas historias de moda, belleza, eventos y estilo de vida de LIGHT.",
  });
  const showMore = () => {
    setCount(count + batchSize);
    requestAnimationFrame(() => {
      list.current?.querySelectorAll("article")[count]?.querySelector("a")?.focus({ preventScroll: true });
    });
  };

  return <FrontLayout>
    <section className="latest" aria-labelledby="latest-heading">
      <h1 id="latest-heading">Lo último</h1>
      <div ref={list} className="latest-list" aria-busy={loading}>
        {loading ? <p role="status">Cargando historias…</p> :
          stories.length ? <>
            {stories.slice(0, batchSize).map(article => <LatestStory article={article} key={article.id} />)}
            <SponsorSlot area="latest" />
            {stories.slice(batchSize, count).map(article => <LatestStory article={article} key={article.id} />)}
          </> :
          <p>Aún no hay historias publicadas.</p>}
      </div>
      {stories.length > count && <button className="front-catalog" type="button" onClick={showMore}>Mostrar más</button>}
    </section>
    <Newsletter subscribed={subscribed} onSuccess={() => setSubscribed(true)} />
    <SectionGrid />
  </FrontLayout>;
}
