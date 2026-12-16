import type { PageBlock } from "./pageBlocks";
import { safeHref, safeImageUrl } from "./utils";

export const adKey = "public:ads";
export const areas = {
  home: "Portada",
  latest: "Lo último",
  moda: "Moda",
  belleza: "Belleza",
  eventos: "Eventos",
  article: "Artículos",
  living: "Living",
  review: "Reseñas",
  runway: "Runway",
  magazine: "La revista",
};
export type Area = keyof typeof areas;
export const areaKeys = Object.keys(areas) as Area[];
export type Ad = {
  id: string;
  name: string;
  advertiser: string;
  image: string;
  mobile: string;
  alt: string;
  link: string;
  active: boolean;
  start: string;
  end: string;
  priority: number;
  areas: Area[];
};
export type AdSettings = {
  enabled: boolean;
  seconds: number;
  fade: number;
  progress: boolean;
  tall: boolean;
  areas: Area[];
  ads: Ad[];
};
export const defaults: AdSettings = {
  enabled: false,
  seconds: 8,
  fade: 0.8,
  progress: false,
  tall: false,
  areas: areaKeys,
  ads: [],
};

export function newAd(): Ad {
  return {
    id: crypto.randomUUID(),
    name: "",
    advertiser: "",
    image: "",
    mobile: "",
    alt: "",
    link: "",
    active: false,
    start: "",
    end: "",
    priority: 0,
    areas: areaKeys,
  };
}

export function status(ad: Ad, now: number) {
  if (!ad.active) return "Pausado";
  if (ad.end && Date.parse(ad.end) <= now) return "Finalizado";
  if (ad.start && Date.parse(ad.start) > now) return "Programado";
  return "Activo";
}

export function validAd(ad: Ad) {
  return Boolean(
    ad.id &&
      ad.name.trim() &&
      ad.alt.trim() &&
      ad.areas.length &&
      safeImageUrl(ad.image) &&
      (!ad.mobile || safeImageUrl(ad.mobile)) &&
      (!ad.link || safeHref(ad.link)) &&
      !/[\\\t\r\n]/.test(ad.image + ad.mobile + ad.link) &&
      (!ad.start || Number.isFinite(Date.parse(ad.start))) &&
      (!ad.end || Number.isFinite(Date.parse(ad.end))) &&
      (!ad.start || !ad.end || Date.parse(ad.start) < Date.parse(ad.end))
  );
}

// All campaigns in a slot share its format to keep the surrounding stories still.
export function playlist(settings: AdSettings, area: Area, now: number) {
  if (!settings.enabled || !settings.areas.includes(area)) return [];
  return settings.ads
    .filter(ad => ad.areas.includes(area) && validAd(ad) && status(ad, now) === "Activo")
    .sort((a, b) => b.priority - a.priority);
}

// Ignore nested columns. Never separate a heading, caption, quote or gallery from its text.
export function articleGap(blocks: Pick<PageBlock, "type" | "content">[]) {
  const words = blocks.map(block =>
    block.type === "paragraph" ? block.content.trim().match(/\S+/g)?.length || 0 : 0
  );
  const total = words.reduce((a, b) => a + b, 0);
  let before = 0,
    best = blocks.length,
    distance = total;
  if (total < 450) return best;
  for (let i = 1; i < words.length; i++) {
    before += words[i - 1];
    const delta = Math.abs(before - total / 2);
    if (words[i - 1] && words[i] && before >= 150 && total - before >= 150 && delta < distance) {
      best = i;
      distance = delta;
    }
  }
  return best;
}
