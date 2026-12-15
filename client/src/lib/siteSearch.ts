import type { EditorialArticle } from "./editorial";
import { livingCategoryOf, livingHref, type LivingGuide } from "./living";
import type { RunwayBrand } from "./runway";
import { originalStory } from "@shared/storyMetadata";

export type SearchEntry = [
  title: string,
  href: string,
  label: string,
  keywords?: string,
];

const sections: SearchEntry[] = [
  ["Lo último", "/latest", "Historias recientes", "Latest novedades"],
  ["Moda", "/moda", "Sección editorial"],
  ["Belleza", "/belleza", "Cuidado y belleza"],
  ["Eventos", "/eventos", "Crónicas y encuentros"],
  ["Living", "/living", "Reseñas y lugares"],
  ["Runway", "/runway", "Pasarelas y marcas"],
  ["Masthead", "/masthead", "Equipo editorial LIGHT"],
  ["Business", "/business", "Colaboraciones y oportunidades"],
  ["Archivo", "/archivo", "Historias LIGHT"],
  ["La revista", "/sobre-moda", "Ediciones LIGHT"],
  ["About Us", "/about", "Quiénes somos"],
];

export function searchIndex(
  articles: EditorialArticle[],
  brands: RunwayBrand[],
  guide: LivingGuide | null,
  closed: Set<string>
): SearchEntry[] {
  const entries = sections.filter(([, path]) => !closed.has(path));
  for (const article of articles) {
    if (article.status !== "published" || !article.isVisible) continue;
    entries.push([
      article.title,
      "/historias/" + (article.slug || article.id),
      article.category,
      [article.author, article.excerpt, article.lead].join(" "),
    ]);
  }
  entries.push([
    originalStory.title,
    originalStory.path,
    "Moda · Edición original",
    originalStory.description,
  ]);
  if (!closed.has("/runway")) {
    for (const brand of brands) {
      entries.push([
        brand.brand,
        "/runway/" + brand.slug,
        "Runway",
        [brand.city, brand.season, ...brand.tags].join(" "),
      ]);
    }
  }
  if (guide && !closed.has("/living")) {
    for (const place of guide.items) {
      const category = livingCategoryOf(guide, place);
      if (category)
        entries.push([
          place.name,
          livingHref(place),
          "Living · " + category.label,
          [place.place, place.category, place.verdict].join(" "),
        ]);
    }
  }
  return entries;
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function searchSite(entries: SearchEntry[], query: string) {
  const term = normalize(query);
  if (!term) return entries.slice(0, 12);
  const words = term.split(/\s+/);
  const score = ([title]: SearchEntry) =>
    normalize(title) === term ? 2 : normalize(title).includes(term) ? 1 : 0;
  return entries
    .filter(([title, , label, keywords]) => {
      const text = normalize([title, label, keywords].join(" "));
      return words.every(word => text.includes(word));
    })
    .sort((a, b) => score(b) - score(a));
}
