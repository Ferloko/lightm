import { useEffect } from "react";
import { pageMetadata, type StorySummary } from "@shared/storyMetadata";

function applyMetadata(story?: StorySummary) {
  const origin = import.meta.env.VITE_SITE_URL || window.location.origin;
  const { title, canonical, tags } = pageMetadata(origin, story);
  document.title = title;
  document
    .querySelector('link[rel="canonical"]')
    ?.setAttribute("href", canonical);
  for (const [name, value] of Object.entries(tags)) {
    const attribute = name.startsWith("og:") ? "property" : "name";
    document
      .querySelector(`meta[${attribute}="${name}"]`)
      ?.setAttribute("content", value);
  }
}

export function useStoryMetadata(story: StorySummary | null) {
  useEffect(() => {
    if (!story) return;
    applyMetadata(story);
    return () => applyMetadata();
  }, [story?.path, story?.title, story?.description, story?.image, story?.type]);
}
