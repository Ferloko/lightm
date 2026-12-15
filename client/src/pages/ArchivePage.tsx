import { ArrowUpRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { ArchiveHighlights } from "@/components/ArchiveHighlights";
import { StoryCardsSkeleton } from "@/components/EditorialSkeleton";
import { FrontLayout } from "@/components/FrontLayout";
import { PageCover, StoryTile } from "@/components/Publication";
import { usePageBanner } from "@/lib/pageBanners";
import { useArchivePlacements } from "@/lib/archivePlacements";
import { usePublishedStories } from "@/hooks/usePublishedStories";
import { newestFirst } from "@/lib/homeLayout";

const categories = ["Todo", "Moda", "Belleza", "Eventos", "Living"];

export default function ArchivePage() {
  const banner = usePageBanner("archivo");
  const { articles, loading } = usePublishedStories();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todo");
  const [placements] = useArchivePlacements();
  const recent = useMemo(() => newestFirst(articles), [articles]);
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
      <ArchiveHighlights articles={articles} placements={placements} loading={loading} />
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
