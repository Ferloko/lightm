import { expect, it } from "vitest";
import { compareEditionNumbers, createMagazineEdition } from "./magazineCatalog";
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
