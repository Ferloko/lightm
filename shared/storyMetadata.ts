// The original print feature keeps its own URL, independent of CMS titles.
export const originalStory = {
  path: "/editoriales/vestirse-de-futuro",
  title: "Vestirse de futuro.",
  description:
    "Las prendas ya no siguen una sola dirección. Un armario más libre mezcla memoria, tecnología y una nueva idea de lo que significa estar bien vestido.",
  image:
    "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=90",
};
export const originalSlug = "vestirse-de-futuro";

export type StorySummary = typeof originalStory & { type?: "article" | "website" };

function imageUrl(value: string, origin: string) {
  if (value) {
    try {
      const url = new URL(value, origin);
      if (["http:", "https:"].includes(url.protocol)) return url.href;
    } catch {
      /* Default cover below. */
    }
  }
  return new URL("/og-image.jpg", origin).href;
}

export function pageMetadata(origin: string, story?: StorySummary) {
  const title = story?.title || "LIGHT: Moda, Belleza, Cultura y Sociedad";
  const description =
    story?.description ||
    "Una revista digital sobre estilo, belleza, cultura y las ideas que mueven la conversación.";
  const canonical = new URL(story?.path || "/", origin).href;
  const image = imageUrl(story?.image || "", origin);
  const tags: Record<string, string> = {
    description,
    "og:type": story?.type ?? (story ? "article" : "website"),
    "og:title": title,
    "og:description": description,
    "og:url": canonical,
    "og:image": image,
    "og:image:alt": story?.title || "Portada de LIGHT",
    "twitter:title": title,
    "twitter:description": description,
    "twitter:image": image,
  };
  return {
    title: story ? title + " — LIGHT" : "LIGHT Website - Revista de estilo",
    canonical,
    tags,
  };
}

export function storySummary(
  slug: string,
  title: string,
  excerpt: string,
  lead: string,
  image: string
): StorySummary {
  return {
    path: "/historias/" + encodeURIComponent(slug),
    title,
    description: (excerpt?.trim() || lead?.trim() || title)
      .replace(/\s+/g, " ")
      .slice(0, 220),
    image,
  };
}
