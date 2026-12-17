import type { EditorialArticle } from "./editorial";
import type { PageBlock } from "./pageBlocks";

export const categories = ["Moda", "Belleza", "Eventos", "Living"];
export function sectionChange(article: EditorialArticle, category: string) {
  const [prefix, ...rest] = article.eyebrow.split("/");
  const standard = [...categories, article.category].some(c => c.toLowerCase() === prefix.trim().toLowerCase());
  return {
    category,
    eyebrow:
      standard || !article.eyebrow.trim()
        ? category + " / " + (rest.join("/").trim() || "HISTORIA")
        : article.eyebrow,
  };
}
export function eyebrowChange(eyebrow: string) {
  const prefix = eyebrow.split("/")[0].trim().toLowerCase();
  const category = categories.find(c => c.toLowerCase() === prefix);
  return category ? { eyebrow, category } : { eyebrow };
}
export function safeLink(value?: string) {
  if (!value) return;
  try {
    const u = new URL(value);
    return ["https:", "http:", "mailto:"].includes(u.protocol) ? u.href : undefined;
  } catch {
    return;
  }
}
export function rootBlocks(blocks: PageBlock[]) {
  const placed = new Set(
    blocks.flatMap(b => (b.type === "grid" && b.gridColumns ? [...b.gridColumns.left, ...b.gridColumns.right] : []))
  );
  return blocks.filter(b => !placed.has(b.id));
}
export function reorder(blocks: PageBlock[], id: string, direction: 1 | -1) {
  const roots = rootBlocks(blocks);
  const position = roots.findIndex(b => b.id === id);
  if (position < 0) return blocks;
  const target = roots[position + direction];
  const index = blocks.findIndex(b => b.id === id);
  if (!target || index < 0) return blocks;
  const copy = [...blocks],
    next = blocks.indexOf(target);
  [copy[index], copy[next]] = [copy[next], copy[index]];
  return copy;
}
export function duplicate(blocks: PageBlock[], block: PageBlock) {
  const additions: PageBlock[] = [];
  const clone = (id: string) => {
    const original = blocks.find(b => b.id === id);
    if (!original || original.type === "grid") return [];
    const child = { ...original, id: crypto.randomUUID() };
    additions.push(child);
    return [child.id];
  };
  const copy = { ...block, id: crypto.randomUUID() };
  if (block.gridColumns)
    copy.gridColumns = {
      left: block.gridColumns.left.flatMap(clone),
      right: block.gridColumns.right.flatMap(clone),
    };
  const index = blocks.indexOf(block) + 1;
  return { id: copy.id, blocks: [...blocks.slice(0, index), copy, ...additions, ...blocks.slice(index)] };
}
export function scheduledDemo(item: EditorialArticle, now = Date.now()): EditorialArticle {
  if (item.status !== "draft" || !item.scheduledAt || !(Date.parse(item.scheduledAt) <= now)) return item;
  return {
    ...item,
    status: "published",
    publishedAt: item.publishedAt || item.scheduledAt,
    updatedAt: item.scheduledAt,
    scheduledAt: undefined,
  };
}
// Only restore editable content. Permission, slug, visibility and revision stay current.
export function revisionContent(a: EditorialArticle) {
  const {
    title,
    category,
    eyebrow,
    excerpt,
    lead,
    date,
    image,
    imageCaption,
    blocks,
    author,
    readingTime,
    readingTimeAuto,
    body,
  } = a;
  return {
    title,
    category,
    eyebrow,
    excerpt,
    lead,
    date,
    image,
    imageCaption,
    blocks,
    author,
    readingTime,
    readingTimeAuto,
    body,
  };
}
