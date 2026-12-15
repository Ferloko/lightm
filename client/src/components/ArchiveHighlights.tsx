import { ArrowUpRight } from "lucide-react";
import { useMemo } from "react";
import { Link } from "wouter";
import { StoryCardsSkeleton } from "./EditorialSkeleton";
import { StoryTile } from "./Publication";
import type { ArchivePlacements } from "@/lib/archivePlacements";
import { newestFirst } from "@/lib/homeLayout";
import type { EditorialArticle } from "@/lib/editorial";

function localViewsFor(article: EditorialArticle) {
  try {
    const views = JSON.parse(localStorage.getItem("light_page_views") || "[]") as Array<{ path?: string }>;
    return views.filter(view => view.path === `/historias/${article.slug || article.id}`).length;
  } catch {
    return 0;
  }
}

export function ArchiveHighlights({
  articles,
  placements,
  loading = false,
  only,
}: {
  articles: EditorialArticle[];
  placements: ArchivePlacements;
  loading?: boolean;
  only?: "latest" | "mustRead" | "spotlight";
}) {
  const recent = useMemo(() => newestFirst(articles), [articles]);
  const byOrder = (a: EditorialArticle, b: EditorialArticle) =>
    (placements[a.id]?.order ?? 99) - (placements[b.id]?.order ?? 99);
  const marked = (slot: "latest" | "mustRead" | "spotlight") =>
    recent.filter(a => placements[a.id]?.[slot]).sort(byOrder);
  const latest = [...marked("latest"), ...recent.filter(a => !placements[a.id]?.latest)].slice(0, 6);
  const spotlight = marked("spotlight")[0] ?? recent.find(a => a.isFeatured) ?? recent[0];
  const picks = marked("mustRead");
  const mustReads = (
    picks.length ? picks : recent.filter(a => a.isFeatured).sort((a, b) => localViewsFor(b) - localViewsFor(a))
  ).slice(0, 5);
  return (
    <>
      {(!only || only === "latest") && (
        <section className="front-block" id="latest-issue">
          <div className="front-heading">
            <h2>Lo último</h2>
            <Link href="/latest">
              Ver todo <ArrowUpRight size={15} />
            </Link>
          </div>
          {loading ? (
            <StoryCardsSkeleton />
          ) : latest.length ? (
            <div className="press-grid" data-article-source="archive_latest">
              {latest.map(article => (
                <StoryTile key={article.id} article={article} summary={false} />
              ))}
            </div>
          ) : (
            <p>Pronto encontrarás aquí las primeras historias de LIGHT.</p>
          )}
        </section>
      )}
      {(!only || only === "mustRead") && !!mustReads.length && (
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
      {(!only || only === "spotlight") && spotlight && (
        <section className="front-block press-spot" data-article-source="archive_spotlight">
          <h2>Spotlight</h2>
          <StoryTile article={spotlight} />
        </section>
      )}
    </>
  );
}
