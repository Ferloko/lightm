import { editionPath, editionSummary, type PublicEdition } from "../shared/editionMetadata.js";
import { pageMetadata } from "../shared/storyMetadata.js";
import { escapeHtml, renderStory } from "./storyHtml.js";

type Query = Record<string, unknown>;
const numberPattern = /^[a-z0-9_-]{1,48}$/i;

export function editionOrigin(fallback: string) {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(process.env.VITE_SITE_URL || (host ? "https://" + host : fallback)).origin;
}

async function findEdition(number: string): Promise<PublicEdition | undefined> {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Catálogo sin configurar");
  const endpoint = new URL("/rest/v1/site_settings", url);
  endpoint.search = new URLSearchParams({
    select: "value", key: "eq.public:magazine-editions", limit: "1",
  }).toString();
  const res = await fetch(endpoint, { headers: { apikey: key }, signal: AbortSignal.timeout(3500) });
  if (!res.ok) throw new Error("Catálogo no disponible");
  const [row] = await res.json();
  const catalog: PublicEdition[] = row?.value ?? [];
  return catalog.find(item => item.number === number);
}

export async function editionHtml(template: string, origin: string, number: string, embed: boolean) {
  if (!numberPattern.test(number)) return { status: 404, html: template };
  try {
    const edition = await findEdition(number);
    if (!edition) return { status: 404, html: template };
    const summary = editionSummary(edition, embed);
    const html = renderStory(template, origin, summary);
    if (!edition.flipbook?.pages?.length) return { status: 200, html };
    const discovery = new URL("/api/oembed", origin);
    discovery.searchParams.set("url", origin + summary.path);
    discovery.searchParams.set("format", "json");
    const player = origin + editionPath(number, true);
    const tags = [
      '<link rel="alternate" type="application/json+oembed" href="' + escapeHtml(discovery.href) + '" title="' + escapeHtml(summary.title) + '" />',
      '<meta name="twitter:player" content="' + escapeHtml(player) + '" />',
      '<meta name="twitter:player:width" content="960" />',
      '<meta name="twitter:player:height" content="540" />',
    ];
    return {
      status: 200,
      html: html.replace('name="twitter:card" content="summary_large_image"', 'name="twitter:card" content="player"')
        .replace("</head>", () => tags.join("\n") + "\n</head>"),
    };
  } catch {
    // Keep the browser reader available during brief catalogue outages.
    return { status: 200, html: template };
  }
}

function positive(value: unknown, fallback: number) {
  return typeof value === "string" && /^[1-9]\d{0,6}$/.test(value) ? Number(value) : fallback;
}

export async function editionOEmbed(origin: string, query: Query) {
  const missing = { status: 404, body: { error: "Edición no disponible" } };
  if (query.format && query.format !== "json") return { status: 501, body: { error: "Solo se admite JSON" } };
  if (typeof query.url !== "string" || !URL.canParse(query.url)) return missing;
  // Never fetch a caller-provided URL. Resolve the volume against the public catalogue only.
  const url = new URL(query.url);
  if (url.origin !== origin || url.username || url.password) return missing;
  const number = /^\/(?:embed\/)?revista\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  if (!number || !numberPattern.test(number)) return missing;
  try {
    const edition = await findEdition(number);
    if (!edition?.flipbook?.pages?.length) return missing;
    const summary = editionSummary(edition);
    const width = Math.max(1, Math.min(960, positive(query.maxwidth, 960), Math.floor(positive(query.maxheight, 540) * 16 / 9)));
    const height = Math.max(1, Math.round(width * 9 / 16));
    const player = origin + editionPath(number, true);
    const html = '<iframe src="' + escapeHtml(player) + '" title="' + escapeHtml(summary.title) +
      '" width="' + width + '" height="' + height +
      '" style="border:0;width:100%;max-width:' + width + 'px;aspect-ratio:16/9;height:auto" allow="fullscreen" allowfullscreen></iframe>';
    return { status: 200, body: {
      version: "1.0", type: "rich", provider_name: "LIGHT Magazine", provider_url: origin,
      title: summary.title, thumbnail_url: pageMetadata(origin, summary).tags["og:image"],
      width, height, html,
    } };
  } catch {
    return { status: 503, body: { error: "Catálogo temporalmente no disponible" } };
  }
}
