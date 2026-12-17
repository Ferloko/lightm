export type PageBlockType = "heading" | "paragraph" | "image" | "quote" | "divider" | "button" | "grid";

export type GridLayout = "left" | "right";

export type TextRun = {text:string;bold?:boolean;italic?:boolean;highlight?:boolean;link?:string};
export type PageBlock = {
  runs?:TextRun[];
  list?: "bullets" | "numbers";
  id: string;
  type: PageBlockType;
  x: number;
  y: number;
  width: number;
  height: number;
  content: string;
  caption?: string;
  imageAlign?: "full" | "left" | "right";
  gridLayout?: GridLayout;
  gridSplit?: number;
  gridColumns?: { left: string[]; right: string[] };
  color?: string;
  fontSize?: number;
};

export const CANVAS_WIDTH = 900;

export function makeBlock(type: PageBlockType, index = 0): PageBlock {
  const defaults: Record<PageBlockType, Pick<PageBlock, "width" | "height" | "content" | "fontSize">> = {
    heading: { width: 620, height: 120, content: "", fontSize: 58 },
    paragraph: { width: 520, height: 120, content: "", fontSize: 18 },
    image: { width: 420, height: 280, content: "", fontSize: 16 },
    quote: { width: 500, height: 130, content: "", fontSize: 30 },
    divider: { width: 620, height: 2, content: "", fontSize: 16 },
    button: { width: 180, height: 44, content: "", fontSize: 12 },
    grid: { width: 780, height: 360, content: "Distribución editorial", fontSize: 16 },
  };
  const preset = defaults[type];
  return { id: `${type}-${Date.now()}-${index}`, type, x: 80 + (index % 2) * 40, y: 70 + index * 150, color: "#171717", ...preset };
}

export function starterBlocks(): PageBlock[] {
  return [makeBlock("heading", 0), makeBlock("paragraph", 1), makeBlock("image", 2), makeBlock("quote", 3)];
}

export function blocksHeight(blocks: PageBlock[]) {
  return Math.max(920, ...blocks.map((block) => block.y + block.height + 100));
}

// Earlier drafts stored these examples as real text. New drafts use placeholders.
const exampleText = new Set([
  "Un nuevo título editorial",
  "Escribe una entrada, una observación o el comienzo de una historia.",
  "Una frase que merece espacio.",
]);

export function publicationProblem(blocks: PageBlock[]): string | null {
  if (blocks.some(block => exampleText.has(block.content.trim()))) {
    return "Sustituye o elimina los textos de ejemplo antes de publicar.";
  }
  if (!blocks.some(block => ["paragraph", "quote", "image"].includes(block.type) && block.content.trim())) {
    return "Añade un párrafo, una cita o una imagen al cuerpo de la historia antes de publicar.";
  }
  return null;
}
