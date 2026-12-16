import { describe, expect, it } from "vitest";
import { emptyFilters, filterArticles } from "./StudioArchive";
import type { EditorialArticle } from "@/lib/editorial";

const sample = [
  { title: "Sastrería de otoño", category: "Moda", author: "Ana", status: "draft" },
  {
    title: "Corte y color",
    category: "Belleza",
    author: "Ana",
    status: "published",
    excerpt: "Tendencias de otoño",
  },
  { title: "Otoño en la costa", category: "Moda", author: "Luz", status: "published" },
] as EditorialArticle[];

describe("Artículos de LIGHT Studio", () => {
  it("busca sin tildes en título, bajada y autor", () => {
    expect(filterArticles(sample, { ...emptyFilters, query: "  OTONO " })).toEqual(sample);
    expect(filterArticles(sample, { ...emptyFilters, query: "LUZ" })).toEqual([sample[2]]);
  });
  it("combina los filtros y conserva el orden al limpiarlos", () => {
    const filters = { query: "otoño", status: "draft", category: "Moda", author: "Ana" };
    expect(filterArticles(sample, filters)).toEqual([sample[0]]);
    expect(filterArticles(sample, { ...filters, status: "published" })).toEqual([]);
    expect(filterArticles(sample, emptyFilters)).toEqual(sample);
  });
});
