import type { StorySummary } from "./storyMetadata.js";

export type PublicEdition = {
  number: string;
  title: string;
  date?: string;
  dek?: string;
  coverImage?: string;
  flipbook?: { pages?: string[] };
};

export function editionPath(number: string, embed = false) {
  return (embed ? "/embed" : "") + "/revista/" + encodeURIComponent(number);
}

export function editionSummary(edition: PublicEdition, embed = false): StorySummary {
  const { number, title, date, dek, coverImage, flipbook } = edition;
  const label = /^Edición Vol\.\s*\d+$/i.test(title) ? date : title;
  return {
    path: editionPath(number, embed),
    type: "website",
    title: "LIGHT Magazine Vol. " + number + (label ? " · " + label : ""),
    description: dek?.trim() || "Abre la revista y pasa las páginas de esta edición de LIGHT.",
    image: coverImage || flipbook?.pages?.[0] || "",
  };
}
