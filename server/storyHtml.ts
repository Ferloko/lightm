import {
  originalSlug,
  originalStory,
  pageMetadata,
  storySummary,
  type StorySummary,
} from "../shared/storyMetadata.js";

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Social crawlers read the HTML response before the React application starts.
export function renderStory(
  template: string,
  origin: string,
  story: StorySummary
) {
  const { title, canonical, tags } = pageMetadata(origin, story);
  return template
    .replace(
      /<title>.*?<\/title>/,
      () => "<title>" + escapeHtml(title) + "</title>"
    )
    .replace(
      /<link rel="canonical"[^>]*>/,
      () => '<link rel="canonical" href="' + escapeHtml(canonical) + '" />'
    )
    .replace(
      /<meta (name|property)="([^"]+)" content="[^"]*"\s*\/?>/g,
      (tag, attribute, key) =>
        Object.hasOwn(tags, key)
          ? "<meta " +
            attribute +
            '="' +
            key +
            '" content="' +
            escapeHtml(tags[key]) +
            '" />'
          : tag
    );
}

async function publicStory(slug: string, url: string, key: string) {
  const endpoint = new URL("/rest/v1/articles", url);
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(slug);
  endpoint.search = new URLSearchParams({
    select: "id,slug,title,excerpt,lead,cover_image_path",
    status: "eq.published",
    is_visible: "eq.true",
    ...(uuid
      ? { or: "(slug.eq." + slug + ",id.eq." + slug + ")" }
      : { slug: "eq." + slug }),
    limit: "1",
  }).toString();
  const response = await fetch(endpoint, {
    headers: { apikey: key },
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error("No se pudo cargar la historia.");
  const [row] = await response.json();
  return row
    ? storySummary(
        row.slug || row.id,
        row.title,
        row.excerpt,
        row.lead,
        row.cover_image_path
      )
    : null;
}

export async function storyHtml(
  template: string,
  slug: string | null,
  fallbackOrigin: string
) {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const origin =
    process.env.VITE_SITE_URL || (host ? "https://" + host : fallbackOrigin);
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  // null identifies the original feature, which has its own route.
  if (slug === null)
    return { status: 200, html: renderStory(template, origin, originalStory) };
  if (!url || !key) {
    return {
      status: 200,
      html:
        slug === originalSlug
          ? renderStory(template, origin, originalStory)
          : template,
    };
  }
  try {
    const story = await publicStory(slug, url, key);
    if (story)
      return { status: 200, html: renderStory(template, origin, story) };
    if (slug === originalSlug)
      return {
        status: 200,
        html: renderStory(template, origin, originalStory),
      };
    return { status: 404, html: template };
  } catch {
    // Let the browser retry via the normal public client during a transient failure.
    return { status: 200, html: template };
  }
}
