import { describe, expect, it } from "vitest";
import { articleGap, defaults, newAd, playlist, status, validAd, type Ad } from "./ads";

const now = Date.parse("2026-12-15T16:00:00Z");
const ad: Ad = {
  ...newAd(),
  active: true,
  name: "Revista",
  image: "/images/cover.jpg",
  alt: "Ediciones de LIGHT",
  link: "/sobre-moda",
};
const settings = { ...defaults, enabled: true, ads: [ad] };

describe("Publicidad", () => {
  it("starts disabled and omits empty or paused campaigns", () => {
    expect(playlist({ ...defaults, ads: [ad] }, "home", now)).toEqual([]);
    expect(playlist({ ...settings, ads: [] }, "home", now)).toEqual([]);
    expect(playlist({ ...settings, ads: [{ ...ad, active: false }] }, "home", now)).toEqual([]);
  });

  it("applies global and campaign placement filters", () => {
    expect(playlist({ ...settings, areas: ["article"] }, "home", now)).toEqual([]);
    expect(playlist({ ...settings, ads: [{ ...ad, areas: ["article"] }] }, "home", now)).toEqual([]);
    expect(defaults.areas).not.toContain("archivo");
  });

  it("orders active campaigns by priority without mutating settings", () => {
    const first = { ...ad, id: "first", priority: 4 };
    const ads = [ad, first];
    expect(playlist({ ...settings, ads }, "home", now)).toEqual([first, ad]);
    expect(ads[0]).toBe(ad);
  });

  it("schedules absolute dates with an exclusive end", () => {
    const item = { ...ad, start: new Date(now).toISOString(), end: new Date(now + 5000).toISOString() };
    expect(status(item, now - 1)).toBe("Programado");
    expect(status(item, now)).toBe("Activo");
    expect(status(item, now + 5000)).toBe("Finalizado");
    expect(validAd({ ...item, end: item.start })).toBe(false);
  });

  it("rejects invalid images and unsafe links", () => {
    for (const link of ["javascript:alert(1)", "//example.com", "/\\evil.com", "data:text/html,hello"]) {
      expect(validAd({ ...ad, link })).toBe(false);
    }
    expect(validAd({ ...ad, mobile: "data:image/png,hi" })).toBe(false);
    expect(validAd({ ...ad, link: "" })).toBe(true);
  });
});

describe("Article placement", () => {
  const paragraph = { type: "paragraph" as const, content: "light ".repeat(160) };
  it("uses the nearest safe middle gap on long stories", () => {
    expect(articleGap([paragraph, paragraph, paragraph, paragraph])).toBe(2);
  });
  it("falls back to the end of short or illustrated stories", () => {
    expect(articleGap([paragraph, paragraph])).toBe(2);
    for (const type of ["image", "quote", "grid", "heading"] as const) {
      expect(
        articleGap([paragraph, { type, content: "" }, paragraph, { type, content: "" }, paragraph])
      ).toBe(5);
    }
  });
});
