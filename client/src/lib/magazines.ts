import type { Flipbook } from "@/lib/flipbook";

export type MagazinePreviewPage = {
  label: string;
  title: string;
  text: string;
  image: string;
};

export type MagazineEdition = {
  number: string;
  title: string;
  date: string;
  src: string;
  iframe: string;
  embedHtml?: string;
  tone: "dark" | "light";
  dek: string;
  coverKicker: string;
  coverTitle: string;
  coverNote: string;
  coverImage: string;
  /** Imagen del hero (banner) de la página de la edición; se configura en Dashboard → Ediciones. */
  heroImage?: string;
  /** Parte de la imagen que queda visible en el hero. */
  heroPosition?: "top" | "center" | "bottom";
  previewPages: MagazinePreviewPage[];
  /** Lector propio (imágenes en Supabase Storage). Si existe, sustituye a Heyzine. */
  flipbook?: Flipbook;
};

// Muestras públicas de LIGHT para la primera carga sin caché y la vista sin conexión a Supabase.
export const editions: MagazineEdition[] = [
  {
    number: "01",
    title: "Edición inaugural",
    date: "Archivo digital",
    src: "https://heyzine.com/flip-book/6a853c2672.html",
    iframe: "https://heyzine.com/flip-book/6a853c2672.html",
    tone: "dark",
    dek: "El primer gesto de LIGHT: una mirada abierta al estilo, la imagen y las conversaciones que permanecen.",
    coverKicker: "LIGHT / ARCHIVO",
    coverTitle: "Mirar de cerca",
    coverNote: "Estilo · Cultura · Sociedad",
    coverImage: "https://i.imgur.com/Tzhqio1.png",
    previewPages: [
      { label: "02 / Ensayo", title: "La forma de estar", text: "Una conversación sobre vestir, habitar y elegir con intención.", image: "https://i.imgur.com/oSyrKX4.png" },
      { label: "08 / Perfil", title: "El gesto propio", text: "Personas que convierten la intuición en una manera de mirar.", image: "https://i.imgur.com/UBE3M8Z.png" },
      { label: "16 / Archivo", title: "Objetos con memoria", text: "Piezas, texturas y pequeños rituales que cuentan una época.", image: "https://i.imgur.com/GYojWxI.png" },
      { label: "24 / Belleza", title: "Piel de invierno", text: "La belleza como cuidado, tiempo y presencia.", image: "https://i.imgur.com/MyDCnU8.png" },
      { label: "32 / Cultura", title: "La ciudad como estudio", text: "Lugares para perderse y volver a encontrar una idea.", image: "https://i.imgur.com/dbPKMkq.png" },
      { label: "40 / Cierre", title: "Una nota final", text: "Lo que queda cuando dejamos de mirar deprisa.", image: "https://i.imgur.com/aUes1ht.png" },
      { label: "48 / Archivo", title: "La materia del tiempo", text: "Objetos que guardan una forma de mirar.", image: "https://i.imgur.com/bZj7ZZV.png" },
      { label: "56 / Epílogo", title: "Volver a lo esencial", text: "Una última pausa antes de cerrar la edición.", image: "https://i.imgur.com/CfqkI4Y.png" },
      { label: "64 / Conversación", title: "Lo que permanece", text: "Una conversación sobre estilo y memoria.", image: "https://i.imgur.com/VqOEZvl.png" },
      { label: "72 / Última página", title: "Mirar de cerca", text: "El cierre de una edición para volver a empezar.", image: "https://i.imgur.com/YrbVOOH.png" },
      { label: "80 / Nota", title: "Una forma de elegir", text: "Pequeñas decisiones que cambian una mirada.", image: "https://i.imgur.com/Xh64n7W.png" },
      { label: "88 / Cierre", title: "Hasta el próximo número", text: "La conversación queda abierta.", image: "https://i.imgur.com/r3nZ9zz.png" },
    ],
  },
  {
    number: "02",
    title: "La conversación de estilo",
    date: "Edición actual",
    src: "https://heyzine.com/flip-book/cfb0eadb91.html",
    iframe: "https://heyzine.com/flip-book/cfb0eadb91.html",
    tone: "light",
    dek: "Una edición sobre la identidad visual, los cambios de temporada y aquello que nos permite reconocernos.",
    coverKicker: "LIGHT / EDICIÓN 02",
    coverTitle: "La conversación de estilo",
    coverNote: "Moda · Belleza · Ideas",
    coverImage: "https://i.imgur.com/HWAiumq.png",
    previewPages: [
      { label: "04 / Apertura", title: "Todo cambia de forma", text: "Una entrada visual a la temporada que empieza.", image: "https://i.imgur.com/oMj1bwJ.png" },
      { label: "12 / Moda", title: "Vestirse de futuro", text: "Siluetas nuevas para preguntas que ya conocemos.", image: "https://i.imgur.com/1bLOYGp.png" },
      { label: "20 / Conversación", title: "El lenguaje de la imagen", text: "Cuando una fotografía deja de ilustrar y empieza a decir.", image: "https://i.imgur.com/otnoNUV.png" },
      { label: "28 / Belleza", title: "La materia del rostro", text: "Texturas, gestos y una rutina entendida como pausa.", image: "https://i.imgur.com/9vDlDhx.png" },
      { label: "36 / Sociedad", title: "Voces en presente", text: "Personas que están moviendo la conversación.", image: "https://i.imgur.com/oqsq4Sy.png" },
      { label: "44 / Última página", title: "Para volver a mirar", text: "Una selección breve para cerrar la edición.", image: "https://i.imgur.com/L9grQPT.png" },
      { label: "52 / Belleza", title: "Rituales de luz", text: "La belleza entendida como una práctica cotidiana.", image: "https://i.imgur.com/my4BDvZ.png" },
      { label: "60 / Cierre", title: "La conversación continúa", text: "Ideas para llevar más allá de estas páginas.", image: "https://i.imgur.com/7DSvJLx.png" },
      { label: "68 / Perfil", title: "Una voz propia", text: "Personas que están cambiando el presente.", image: "https://i.imgur.com/4GDSnCm.png" },
      { label: "76 / Moda", title: "Otra silueta", text: "Una nueva forma de habitar la ropa.", image: "https://i.imgur.com/UWprM2c.png" },
      { label: "84 / Cultura", title: "El mundo alrededor", text: "Ideas, lugares y objetos para mirar distinto.", image: "https://i.imgur.com/L3Y6mSP.png" },
      { label: "92 / Cierre", title: "Seguimos conversando", text: "La última página nunca es el final.", image: "https://i.imgur.com/UQ5xydl.png" },
    ],
  },
];

export function getMagazineEdition(number: string) {
  return editions.find((edition) => edition.number === number);
}
