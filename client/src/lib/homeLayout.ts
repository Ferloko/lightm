import type { ArchivePlacements } from "./archivePlacements";
import type { EditorialArticle } from "./editorial";

export const homeSections = ["Moda", "Belleza", "Eventos", "Living", "Runway"];

export function publicationDate(article: EditorialArticle) {
  return article.publishedAt || article.date || article.updatedAt;
}

export function newestFirst(articles: EditorialArticle[]) {
  const time = (article: EditorialArticle) => Date.parse(publicationDate(article)) || 0;
  return [...articles].sort((a, b) => time(b) - time(a));
}

export function homeLayout(articles: EditorialArticle[], placements: ArchivePlacements) {
  const ordered = [...articles].sort((a, b) =>
    (placements[a.id]?.order ?? 99) - (placements[b.id]?.order ?? 99)
  );
  const recent = newestFirst(articles);
  const featured = articles.filter(a => a.isFeatured).sort((a, b) => a.featuredOrder - b.featuredOrder);
  const hero = ordered.find(a => placements[a.id]?.homeHero) ?? featured[0] ?? recent[0];
  const lead = ordered.find(a => placements[a.id]?.homeFeature && a.id !== hero?.id);
  const selected = ordered.filter(a => placements[a.id]?.homeSelection);
  // Las selecciones manuales tienen prioridad. Las publicaciones recientes completan la cuadrícula.
  const seen = new Set([hero?.id, lead?.id]);
  const stories = [...selected, ...recent].filter(article => {
    if (seen.has(article.id)) return false;
    seen.add(article.id);
    return true;
  }).slice(0, Math.max(6, selected.length));
  const categories = homeSections.map(label => ({
    label,
    stories: recent.filter(a => a.category.trim().toLowerCase() === label.toLowerCase()).slice(0, 3),
  })).filter(group => group.stories.length > 0);

  return { hero, lead, stories, categories };
}
