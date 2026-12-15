import { describe, expect, it } from "vitest";
import { homeLayout } from "./homeLayout";
import type { EditorialArticle } from "./editorial";
import type { ArchivePlacement } from "./archivePlacements";

const article = (id: string, category = "Moda") => ({
  id, category, publishedAt: "2026-11-" + id, updatedAt: "2026-12-01",
} as EditorialArticle);
const slot = (values: Partial<ArchivePlacement>) => ({
  order: 1, homeSelection: false, homeHero: false, homeFeature: false,
  latest: false, spotlight: false, mustRead: false, ...values,
});

describe("Portada LIGHT", () => {
  it("respeta los espacios editoriales sin repetir historias en la apertura", () => {
    const articles = ["01","02","03","04","05","06"].map(id => article(id));
    const layout = homeLayout(articles, {
      "01": slot({ homeHero: true, homeSelection: true }),
      "02": slot({ homeFeature: true, homeSelection: true }),
      "03": slot({ homeSelection: true, order: 2 }),
      "04": slot({ homeSelection: true, order: 1 }),
    });
    expect(layout.hero.id).toBe("01");
    expect(layout.lead?.id).toBe("02");
    expect(layout.stories.map(a => a.id)).toEqual(["04","03","06","05"]);
  });
  it("ordena por publicación y omite categorías vacías", () => {
    const layout = homeLayout([article("01"), article("04"), article("03","eventos"), article("02"), article("05")], {});
    expect(layout.hero.id).toBe("05");
    expect(layout.categories.map(c => c.label)).toEqual(["Moda","Eventos"]);
    expect(layout.categories[0].stories.map(a => a.id)).toEqual(["05","04","02"]);
  });
  it("admite una portada vacía o con una sola historia", () => {
    expect(homeLayout([], {})).toMatchObject({ stories: [], categories: [] });
    expect(homeLayout([article("01")], {}).stories).toEqual([]);
  });
});
