import { ArrowUpRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "wouter";
import { StoryCardsSkeleton } from "@/components/EditorialSkeleton";
import { FrontLayout } from "@/components/FrontLayout";
import { PageCover, StoryTile } from "@/components/Publication";
import { usePageBanner } from "@/lib/pageBanners";
import { useArchivePlacements } from "@/lib/archivePlacements";
import { usePublishedStories } from "@/hooks/usePublishedStories";
import { newestFirst } from "@/lib/homeLayout";
import type { EditorialArticle } from "@/lib/editorial";

const categories = ["Todo", "Moda", "Belleza", "Eventos", "Living"];

function localViewsFor(article: EditorialArticle) {
  try {
    const views = JSON.parse(localStorage.getItem("light_page_views") || "[]") as Array<{ path?: string }>;
    return views.filter(view => view.path === `/historias/${article.slug || article.id}`).length;
  } catch {
    return 0;
  }
}

export default function ArchivePage() {
  const banner = usePageBanner("archivo");
  const { articles, loading } = usePublishedStories();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todo");
  const [placements] = useArchivePlacements();
  const recent = useMemo(() => newestFirst(articles), [articles]);
  const popular = useMemo(
    () =>
      [...articles].sort(
        (a, b) =>
          Number(placements[b.id]?.mustRead) - Number(placements[a.id]?.mustRead) ||
          localViewsFor(b) - localViewsFor(a) ||
          Number(b.isFeatured) - Number(a.isFeatured) ||
          (b.date || "").localeCompare(a.date || "")
      ),
    [articles, placements]
  );
  const hasExplicitSpotlight = Object.values(placements).some(placement => placement.spotlight);
  const hasExplicitMustReads = Object.values(placements).some(placement => placement.mustRead);
  const spotlight =
    (hasExplicitSpotlight
      ? articles.find(article => placements[article.id]?.spotlight)
      : recent.find(article => article.isFeatured)) || recent[0];
  const mustReads = (
    hasExplicitMustReads
      ? articles
          .filter(article => placements[article.id]?.mustRead)
          .sort((a, b) => (placements[a.id]?.order ?? 99) - (placements[b.id]?.order ?? 99))
      : popular.filter(article => article.isFeatured)
  ).slice(0, 5);
  const categoryArticles =
    selectedCategory === "Todo"
      ? recent
      : recent.filter(article => article.category.toLowerCase() === selectedCategory.toLowerCase());
  const term = search.trim().toLowerCase();
  const results = term
    ? categoryArticles.filter(article =>
        [article.title, article.category, article.excerpt, article.lead, article.author].some(value =>
          value?.toLowerCase().includes(term)
        )
      )
    : categoryArticles;

  return (
    <FrontLayout>
      <PageCover banner={banner} compact>
        <a className="front-read" href="#buscar">
          Buscar historias <ArrowUpRight size={16} />
        </a>
      </PageCover>
      <section className="front-block" id="latest-issue">
        <div className="front-heading">
          <h2>Lo último</h2>
          <Link href="/latest">
            Ver todo <ArrowUpRight size={15} />
          </Link>
        </div>
        {loading ? (
          <StoryCardsSkeleton />
        ) : recent.length ? (
          <div className="press-grid" data-article-source="archive_latest">
            {recent.slice(0, 6).map(article => (
              <StoryTile key={article.id} article={article} summary={false} />
            ))}
          </div>
        ) : (
          <p>Pronto encontrarás aquí las primeras historias de LIGHT.</p>
        )}
      </section>
      {!!mustReads.length && (
        <section className="front-block press-ruled" data-article-source="archive_mustreads">
          <div className="front-heading">
            <h2>Imprescindibles</h2>
            <span>Selección editorial</span>
          </div>
          <div className="press-reads">
            <StoryTile article={mustReads[0]} />
            {mustReads.length > 1 && (
              <div>
                {mustReads.slice(1).map(article => (
                  <StoryTile key={article.id} article={article} summary={false} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}
      {spotlight && (
        <section className="front-block press-spot" data-article-source="archive_spotlight">
          <h2>Spotlight</h2>
          <StoryTile article={spotlight} />
        </section>
      )}
      <section className="front-block press-ruled" id="buscar">
        <div className="press-tools">
          <h2>Archivo</h2>
          <label className="press-search">
            <Search size={18} />
            <input
              type="search"
              aria-label="Buscar en el archivo"
              placeholder="Título, autor o tema"
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </label>
        </div>
        <nav className="press-filters" aria-label="Categorías del archivo">
          {categories.map(category => (
            <button
              key={category}
              type="button"
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
          <span role="status">
            {results.length} {results.length === 1 ? "historia" : "historias"}
          </span>
        </nav>
        {loading ? (
          <StoryCardsSkeleton />
        ) : results.length ? (
          <div className="press-grid">
            {results.map(article => (
              <StoryTile key={article.id} article={article} summary={false} />
            ))}
          </div>
        ) : (
          <p>No encontramos historias con estos filtros.</p>
        )}
      </section>
    </FrontLayout>
  );
}
