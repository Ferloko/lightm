import { describe, expect, it } from "vitest";
import {
  arrangeLivingGuide,
  blankLivingCategory,
  blankLivingItem,
  defaultLivingGuide,
  isLivingPick,
  livingPickCategories,
  livingScoreOf,
  normalizeLivingGuide,
} from "./living";

describe("LIGHT Living", () => {
  it("no destaca automáticamente el primer lugar ni lo sustituye al retirar el Pick", () => {
    const category = blankLivingCategory();
    const first = blankLivingItem(category);
    const second = blankLivingItem(category);
    const guide = { ...defaultLivingGuide, categories: [category], items: [first] };
    expect(arrangeLivingGuide(guide)[0].cover).toBeNull();
    guide.items.push(second);
    guide.categories = livingPickCategories(guide.categories, second, true);
    expect(arrangeLivingGuide(guide)[0].cover?.id).toBe(second.id);
    guide.categories = livingPickCategories(guide.categories, second, false);
    expect(arrangeLivingGuide(guide)[0]).toMatchObject({ cover: null, items: [first, second] });
  });

  it("conserva las valoraciones de nota única y el orden editorial", () => {
    const category = { ...blankLivingCategory(), label: "Restaurantes", format: "mesa" as const };
    const items = [3.7, 4.9].map(score => ({ ...blankLivingItem(category), score, signature: "Pasta fresca" }));
    const guide = normalizeLivingGuide({ categories: [category], items });
    const section = arrangeLivingGuide(guide)[0];
    expect(section.items.map(livingScoreOf)).toEqual([3.7, 4.9]);
    expect(section.items[0].signature).toBe("Pasta fresca");
    expect(section.cover).toBeNull();
    guide.categories = livingPickCategories(guide.categories, items[0], true);
    expect(arrangeLivingGuide(guide)[0].cover?.id).toBe(items[0].id);
  });

  it("al mover una reseña se limpia el destacado anterior sin cambiar el de destino", () => {
    const [a, b] = [blankLivingCategory(), blankLivingCategory()];
    const first = blankLivingItem(a);
    const second = blankLivingItem(b);
    const picks = [{ ...a, featuredId: first.id }, { ...b, featuredId: second.id }];
    const moved = { ...first, categoryId: b.id };
    const categories = livingPickCategories(picks, moved, false);
    expect(categories[0].featuredId).toBe("");
    expect(isLivingPick(categories[1], second)).toBe(true);
    expect(isLivingPick(categories[1], moved)).toBe(false);
  });

  it("ignora destacados obsoletos y lugares sin categoría", () => {
    const category = { ...blankLivingCategory(), featuredId: "eliminado" };
    const guide = { ...defaultLivingGuide, categories: [category], items: [blankLivingItem(category), blankLivingItem(null)] };
    expect(arrangeLivingGuide(guide)[0]).toMatchObject({ cover: null, count: 1 });
  });

  it("mantiene la selección explícita de una guía antigua y respeta una guía sin Pick", () => {
    const items = defaultLivingGuide.items;
    const old = normalizeLivingGuide({ items, featuredId: items[0].id });
    expect(arrangeLivingGuide(old)[0].cover?.id).toBe(items[0].id);
    expect(arrangeLivingGuide(normalizeLivingGuide({ items }))[0].cover).toBeNull();
  });
});
