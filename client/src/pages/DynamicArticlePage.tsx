import Discussion from "@/components/Discussion";
import { FrontLayout } from "@/components/FrontLayout";
import { Missing, Subscribe } from "@/components/Publication";
import { useEffect, useState } from "react";
import { useStoryMetadata } from "@/hooks/useStoryMetadata";
import { originalSlug, originalStory, storySummary } from "@shared/storyMetadata";
import { Redirect, useRoute } from "wouter";
import { fetchPublishedArticle, type EditorialArticle } from "@/lib/editorial";
import { ArticleSkeleton } from "@/components/EditorialSkeleton";
import PublicArticleView from "@/components/PublicArticleView";
import { articleKeyFromPath, useArticleReadTracking } from "@/lib/articleAnalytics";

export default function DynamicArticlePage() {
  const [, params] = useRoute<{ slug: string }>("/historias/:slug");
  const [article, setArticle] = useState<EditorialArticle | null>(null);

  const [loading, setLoading] = useState(true);
  // Lectura (50 % / final) y tiempo activo, solo cuando el artículo existe y es público.
  useArticleReadTracking(article ? articleKeyFromPath(`/historias/${params?.slug || ""}`) : null);
  useEffect(() => {
    let active = true;
    const slug = decodeURIComponent(params?.slug || "");
    const load = () =>
      fetchPublishedArticle(slug).then(next => {
        if (active) setArticle(next);
      });
    setLoading(true);
    void load().finally(() => {
      if (active) setLoading(false);
    });
    // Re-check when the reader comes back to the tab: a hidden article becomes the 404.
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [params?.slug]);
  useStoryMetadata(
    article
      ? storySummary(article.slug || article.id, article.title, article.excerpt, article.lead, article.image)
      : null
  );
  if (!loading && !article && params?.slug === originalSlug) return <Redirect to={originalStory.path} replace />;
  if (!article)
    return (
      <FrontLayout>
        {loading ? (
          <ArticleSkeleton />
        ) : (
          <Missing title="Esta historia todavía no existe." href="/archivo" label="Volver al archivo" />
        )}
      </FrontLayout>
    );
  return (
    <FrontLayout hasMain className="press-reading dynamic-article">
      <PublicArticleView article={article} />
      <Discussion key={article.id} story={article.id} />
      <Subscribe />
    </FrontLayout>
  );
}
