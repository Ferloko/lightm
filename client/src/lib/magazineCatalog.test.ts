import { expect, it, vi } from "vitest";
import { compareEditionNumbers, createMagazineEdition, getMagazineEditions } from "./magazineCatalog";
import { editions } from "./magazines";

it("coloca la siguiente edición al final del catálogo por volumen", () => {
  const catalog = ["03", "01", "02"].map(number => ({ ...editions[0], number }));
  const next = createMagazineEdition(catalog);
  expect([next, ...catalog].sort(compareEditionNumbers).map(issue => issue.number))
    .toEqual(["01", "02", "03", "04"]);
});

it("ordena numéricamente aunque cambie la cantidad de dígitos", () => {
  const catalog = ["100", "10", "2", "99"].map(number => ({ ...editions[0], number }));
  expect(catalog.sort(compareEditionNumbers).map(issue => issue.number))
    .toEqual(["2", "10", "99", "100"]);
});

it("muestra doce interiores distintos de la portada en cada edición de respaldo", () => {
  for (const issue of editions) {
    const images = issue.previewPages.map(page => page.image);
    expect(images).toHaveLength(12);
    expect(new Set(images).size).toBe(12);
    expect(images).not.toContain("");
    expect(images).not.toContain(issue.coverImage);
  }
});

it("mantiene los huecos de un volumen incompleto sin insertar páginas de otra revista", () => {
  const first = { ...editions[0].previewPages[0], image: "/interior.png" };
  const entry = { number: "04", previewPages: [first] };
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify([entry]) });
  try {
    const [issue] = getMagazineEditions();
    expect(issue.previewPages).toHaveLength(12);
    expect(issue.previewPages.filter(page => page.image)).toEqual([first]);
  } finally {
    vi.unstubAllGlobals();
  }
});
