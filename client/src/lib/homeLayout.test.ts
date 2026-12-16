import { describe, expect, it } from "vitest";
import { homeLayout, newestFirst } from "./homeLayout";
import type { EditorialArticle } from "./editorial";
import type { ArchivePlacement } from "./archivePlacements";

const article = (id: string, category = "Moda") =>
  ({
    id,
    category,
    publishedAt: "2026-11-" + id,
    updatedAt: "2026-12-01",
  }) as EditorialArticle;
const slot = (values: Partial<ArchivePlacement>) => ({
  order: 1,
  homeSelection: false,
  homeHero: false,
  homeFeature: false,
  latest: false,
  spotlight: false,
  mustRead: false,
  ...values,
});

describe("Portada LIGHT", () => {
  it("respeta los espacios editoriales sin repetir historias en la apertura", () => {
    const articles = ["01", "02", "03", "04", "05", "06"].map(id => article(id));
    const layout = homeLayout(articles, {
      "01": slot({ homeHero: true, homeSelection: true }),
      "02": slot({ homeFeature: true, homeSelection: true }),
      "03": slot({ homeSelection: true, order: 2 }),
      "04": slot({ homeSelection: true, order: 1 }),
    });
    expect(layout.hero.id).toBe("01");
    expect(layout.lead?.id).toBe("02");
    expect(layout.stories.map(a => a.id)).toEqual(["04", "03", "06", "05"]);
  });
  it("rota todos los Hero en orden y no los duplica en Lo último", () => {
    const layout = homeLayout(
      ["01", "02", "03", "04", "05"].map(id => article(id)),
      {
        "02": slot({ homeHero: true, order: 2, homeFeature: true }),
        "03": slot({ homeHero: true, order: 1, homeSelection: true }),
        "04": slot({ homeFeature: true, order: 3 }),
      }
    );
    expect(layout.heroes.map(a => a.id)).toEqual(["03", "02"]);
    expect(layout.lead?.id).toBe("04");
    expect(layout.stories.map(a => a.id)).toEqual(["05", "01"]);
  });
  it("resuelve empates por publicación y mantiene una sola apertura automática", () => {
    const stories = [article("02"), article("04")].map(a => ({ ...a, isFeatured: true }));
    const hero = slot({ homeHero: true });
    expect(homeLayout(stories, { "02": hero, "04": hero }).heroes.map(a => a.id)).toEqual(["04", "02"]);
    expect(homeLayout(stories, {}).heroes).toHaveLength(1);
    expect(homeLayout(stories, { "02": hero }).heroes.map(a => a.id)).toEqual(["02"]);
    expect(homeLayout([], {}).heroes).toEqual([]);
  });
  it("ordena por publicación y omite categorías vacías", () => {
    const layout = homeLayout(
      [article("01"), article("04"), article("03", "eventos"), article("02"), article("05")],
      {}
    );
    expect(layout.hero.id).toBe("05");
    expect(layout.categories.map(c => c.label)).toEqual(["Moda", "Eventos"]);
    expect(layout.categories[0].stories.map(a => a.id)).toEqual(["05", "04", "02"]);
  });
  it("admite una portada vacía o con una sola historia", () => {
    expect(homeLayout([], {})).toMatchObject({ stories: [], categories: [] });
    expect(homeLayout([article("01")], {}).stories).toEqual([]);
  });
});

describe("Lo último", () => {
  it("ordena por fecha de publicación, independientemente de destacados y ediciones posteriores", () => {
    const original = { ...article("01"), isFeatured: true, updatedAt: "2026-12-23" };
    const recent = article("28");
    const legacy = { ...article("07"), publishedAt: undefined, date: "2026-11-07" };
    const articles = [original, recent, legacy];
    expect(newestFirst(articles)).toEqual([recent, legacy, original]);
    expect(articles[0]).toBe(original);
  });

  it("compara instantes con distintas zonas horarias", () => {
    const a = { ...article("01"), publishedAt: "2026-11-01T23:30:00-03:00" };
    const b = { ...article("02"), publishedAt: "2026-11-02T00:45:00Z" };
    expect(newestFirst([b, a])).toEqual([a, b]);
  });
});
