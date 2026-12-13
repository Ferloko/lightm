import { describe, expect, it } from "vitest";
import { createArticle, resolveArticleSlug } from "./editorial";
import { publicationProblem, starterBlocks } from "./pageBlocks";
import { searchIndex, searchSite } from "./siteSearch";
import { defaultLivingGuide } from "./living";
import { defaultRunwayBrands } from "./runway";

describe("Edición y publicación", () => {
  it("mantiene la URL al corregir el título de una historia publicada", () => {
    const article = {
      ...createArticle("LIGHT"),
      slug: "original",
      title: "Una nueva edición",
    };
    expect(resolveArticleSlug(article, true)).toBe("original");
    expect(resolveArticleSlug(article, false)).toBe("una-nueva-edicion");
  });

  it("inicia la historia sin ejemplos y detecta plantillas antiguas", () => {
    const blocks = starterBlocks();
    expect(blocks.every(block => !block.content)).toBe(true);
    expect(publicationProblem(blocks)).toBeTruthy();
    blocks[1].content = "Una crónica de París.";
    expect(publicationProblem(blocks)).toBeNull();
    blocks[0].content = "Un nuevo título editorial";
    expect(publicationProblem(blocks)).toMatch(/ejemplo/);
  });
});

describe("Buscador público", () => {
  it("encuentra por título y firma sin mostrar borradores ni historias ocultas", () => {
    const article = {
      ...createArticle("Ana Díaz"),
      title: "Abrigos de París",
      slug: "abrigos",
      status: "published" as const,
    };
    const entries = searchIndex(
      [
        article,
        { ...article, status: "draft" },
        { ...article, isVisible: false },
      ],
      [],
      null,
      new Set()
    );
    const results = searchSite(entries, "PARIS abrigos");
    expect(results).toHaveLength(1);
    expect(results[0][1]).toBe("/historias/abrigos");
    expect(searchSite(entries, "ana diaz")).toEqual(results);
  });

  it("incluye reseñas y firmas de las secciones abiertas", () => {
    const entries = searchIndex(
      [],
      defaultRunwayBrands,
      defaultLivingGuide,
      new Set()
    );
    expect(searchSite(entries, "Hermes")[0][1]).toBe("/runway/hermes");
    expect(searchSite(entries, "Casa Aurelia")[0][1]).toBe(
      "/living/casa-aurelia"
    );
    const closed = searchIndex(
      [],
      defaultRunwayBrands,
      defaultLivingGuide,
      new Set(["/runway", "/living"])
    );
    expect(searchSite(closed, "Hermes")).toHaveLength(0);
    expect(searchSite(closed, "Casa Aurelia")).toHaveLength(0);
  });
});
