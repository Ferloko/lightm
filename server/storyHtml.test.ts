import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { originalStory, storySummary } from "../shared/storyMetadata";
import { renderStory, storyHtml } from "./storyHtml";

const template = readFileSync("client/index.html", "utf8");
const origin = "https://light.example";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function publicQuery(rows: object[]) {
  vi.stubEnv("VITE_SITE_URL", origin);
  vi.stubEnv("VITE_SUPABASE_URL", "https://data.example");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public");
  const query = vi.fn(async (_url: URL) => Response.json(rows));
  vi.stubGlobal("fetch", query);
  return query;
}

describe("HTML para compartir historias", () => {
  it("incluye la URL canónica, el título y la imagen antes de ejecutar React", async () => {
    const query = publicQuery([
      {
        slug: "invierno",
        title: "Invierno",
        excerpt: "En París",
        cover_image_path: "/images/foto.jpg",
      },
    ]);
    const { status, html } = await storyHtml(template, "invierno", origin);
    expect(status).toBe(200);
    const params = query.mock.calls[0][0].searchParams;
    expect(params.get("status")).toBe("eq.published");
    expect(params.get("is_visible")).toBe("eq.true");
    expect(params.get("slug")).toBe("eq.invierno");
    expect(html).toContain(
      'rel="canonical" href="https://light.example/historias/invierno"'
    );
    expect(html).toContain('property="og:title" content="Invierno"');
    expect(html).toContain(
      'name="twitter:image" content="https://light.example/images/foto.jpg"'
    );
    expect(html).toContain('name="description" content="En París"');
  });

  it("conserva las comillas, los caracteres especiales y la imagen predeterminada", () => {
    const story = storySummary(
      "moda",
      'A & B "<LIGHT>" $&',
      "",
      "Del  taller",
      ""
    );
    const html = renderStory(template, origin, story);
    expect(html).toContain("A &amp; B &quot;&lt;LIGHT&gt;&quot; $&amp;");
    expect(html).toContain('property="og:description" content="Del taller"');
    expect(html).toContain(
      'property="og:image" content="https://light.example/og-image.jpg"'
    );
  });

  it("prioriza la edición del CMS sobre el enlace antiguo", async () => {
    publicQuery([{ slug: "vestirse-de-futuro", title: "Nueva edición" }]);
    const result = await storyHtml(template, "vestirse-de-futuro", origin);
    expect(result.html).toContain("<title>Nueva edición — LIGHT</title>");
    const original = await storyHtml(template, null, origin);
    expect(original.html).toContain(origin + originalStory.path);
  });

  it("conserva el enlace antiguo si no hay historia publicada y devuelve 404 para otras ausencias", async () => {
    publicQuery([]);
    expect(
      (await storyHtml(template, "vestirse-de-futuro", origin)).html
    ).toContain(origin + originalStory.path);
    expect((await storyHtml(template, "borrador", origin)).status).toBe(404);
  });
});
