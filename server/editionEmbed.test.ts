import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { editionHtml, editionOEmbed } from "./editionEmbed";

const template = readFileSync("client/index.html", "utf8");
const origin = "https://light.example";
const edition = {
  number: "03", title: "Edición Vol. 03", date: "Noviembre", dek: "Una & otra",
  coverImage: "/cubierta.png", flipbook: { pages: ["one.webp", "two.webp"] },
};
const request = vi.fn(async (_url: URL) => Response.json([{ value: [edition] }]));

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://catalog.example");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "publishable");
  vi.stubGlobal("fetch", request);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it.each([true, false])("offers the right social card and discovers the player (embed %s)", async embed => {
  const { status, html } = await editionHtml(template, origin, "03", embed);
  expect(status).toBe(200);
  expect(request.mock.calls[0][0].searchParams.get("key")).toBe("eq.public:magazine-editions");
  expect(html).toContain('property="og:title" content="LIGHT Magazine Vol. 03 · Noviembre"');
  expect(html).toContain('property="og:image" content="https://light.example/cubierta.png"');
  expect(html).toContain('property="og:description" content="Una &amp; otra"');
  expect(html).toContain('name="twitter:player" content="https://light.example/embed/revista/03"');
  expect(html).not.toContain("og-image.jpg");
  const link = html.match(/application\/json\+oembed" href="([^"]+)"/)![1];
  const endpoint = new URL(link.replaceAll("&amp;", "&"));
  expect(endpoint.pathname).toBe("/api/oembed");
  expect(endpoint.searchParams.get("url")).toBe(origin + (embed ? "/embed" : "") + "/revista/03");
  const response = await editionOEmbed(origin, Object.fromEntries(endpoint.searchParams));
  expect(response.body).toMatchObject({ type: "rich", version: "1.0", html: expect.stringContaining('src="https://light.example/embed/revista/03"') });
});

it("fits the post dimensions, allows #leer and escapes titles in the iframe", async () => {
  request.mockResolvedValueOnce(Response.json([{ value: [{ ...edition, title: 'A"><script> & B' }] }]));
  const result = await editionOEmbed(origin, { url: origin + "/revista/03#leer", maxwidth: "688", maxheight: "387" });
  expect(result.body).toMatchObject({ width: 688, height: 387, html: expect.stringContaining("&quot;&gt;&lt;script&gt; &amp; B") });
});

it("declines other origins and unrelated paths without fetching them", async () => {
  for (const url of ["https://other.example/revista/03", origin + "/admin", origin + "/revista/03/extra", "oops"]) {
    expect((await editionOEmbed(origin, { url })).status).toBe(404);
  }
  expect(request).not.toHaveBeenCalled();
});

it("does not advertise readers for nonexistent or external-only issues", async () => {
  expect((await editionHtml(template, origin, "99", false)).status).toBe(404);
  request.mockResolvedValueOnce(Response.json([{ value: [{ ...edition, flipbook: undefined }] }]));
  expect((await editionHtml(template, origin, "03", false)).html).not.toContain("json+oembed");
  request.mockResolvedValueOnce(Response.json([{ value: [{ ...edition, flipbook: undefined }] }]));
  expect((await editionOEmbed(origin, { url: origin + "/revista/03" })).status).toBe(404);
});

it("leaves the browser reader working when the server lookup fails", async () => {
  request.mockRejectedValueOnce(new Error("network"));
  expect(await editionHtml(template, origin, "03", false)).toEqual({ status: 200, html: template });
});
