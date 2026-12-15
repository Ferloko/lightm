import { useEffect, useState } from "react";
import { fetchPublishedArticleSummaries, type EditorialArticle } from "@/lib/editorial";
import { subscribeToTable } from "@/lib/supabase";

export function usePublishedStories() {
  const [articles, setArticles] = useState<EditorialArticle[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const result = await fetchPublishedArticleSummaries();
        if (active) setArticles(result);
      } catch (error) {
        console.warn("[LIGHT] No se pudieron actualizar las historias", error);
      } finally {
        if (active) setLoading(false);
      }
    };
    void refresh();
    const unsubscribe = subscribeToTable("articles", refresh);
    window.addEventListener("light:editorial-updated", refresh);
    return () => { active = false; unsubscribe(); window.removeEventListener("light:editorial-updated", refresh); };
  }, []);

  return { articles, loading };
}
