import { editions, type MagazineEdition } from "@/lib/magazines";
import { getContentSetting, readCachedSetting, saveContentSetting, useContentSetting } from "./contentSettings";

export const magazineEditionsKey = "public:magazine-editions";

const volumeOrder = new Intl.Collator("es", { numeric: true });
export function compareEditionNumbers(a: MagazineEdition, b: MagazineEdition) {
  return volumeOrder.compare(a.number, b.number);
}

function emptyPreviewPage(index: number) {
  return { label: `${String(index + 1).padStart(2, "0")} / Página`, title: "", text: "", image: "" };
}

function normalizeEditions(value: unknown): MagazineEdition[] {
  if (!Array.isArray(value) || !value.length) return editions;
  return (value as MagazineEdition[]).filter((edition) => edition && typeof edition.number === "string").map((edition) => {
    // Keep twelve editable slots without borrowing photographs from another volume.
    const previewPages = Array.isArray(edition.previewPages) ? [...edition.previewPages] : [];
    while (previewPages.length < 12) previewPages.push(emptyPreviewPage(previewPages.length));
    return { ...edition, coverImage: edition.coverImage || (edition.number === "01" ? editions[0].coverImage : ""), previewPages };
  }).sort(compareEditionNumbers);
}

/** Last known catalogue (instant, from cache). Use the hook on pages for live data. */
export function getMagazineEditions(): MagazineEdition[] { return normalizeEditions(readCachedSetting(magazineEditionsKey)); }
export async function fetchMagazineEditions(): Promise<MagazineEdition[]> { return normalizeEditions(await getContentSetting<unknown>(magazineEditionsKey, editions)); }
export function useMagazineEditions() { return useContentSetting<MagazineEdition[]>(magazineEditionsKey, editions, normalizeEditions); }

export async function saveMagazineEditions(nextEditions: MagazineEdition[]) {
  return saveContentSetting(magazineEditionsKey, [...nextEditions].sort(compareEditionNumbers));
}

export function createMagazineEdition(existing: MagazineEdition[] = getMagazineEditions()): MagazineEdition {
  const highest = existing.reduce((max, edition) => Math.max(max, Number.parseInt(edition.number, 10) || 0), 0);
  const number = String(highest + 1).padStart(2, "0");
  return {
    number,
    title: "Nueva edición",
    date: "Edición próxima",
    src: "",
    iframe: "",
    tone: "light",
    dek: "Una nueva conversación de estilo, imagen y cultura.",
    coverKicker: `LIGHT / EDICIÓN ${number}`,
    coverTitle: "Nueva mirada",
    coverNote: "Moda · Belleza · Ideas",
    coverImage: "",
    heroImage: "",
    heroPosition: "center",
    previewPages: Array.from({ length: 12 }, (_, index) => emptyPreviewPage(index)),
  };
}
