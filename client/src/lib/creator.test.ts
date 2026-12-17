import { describe, expect, it } from "vitest";
import { createArticle } from "./editorial";
import { makeBlock } from "./pageBlocks";
import { textRuns } from "../components/creator/FormattedText";
import {
  duplicate,
  eyebrowChange,
  reorder,
  revisionContent,
  rootBlocks,
  safeLink,
  scheduledDemo,
  sectionChange,
} from "./creator";

describe("Article Creator", () => {
  it("syncs standard section labels and keeps custom ones", () => {
    const article = createArticle("Ana");
    article.eyebrow = "Moda / PASARELA";
    expect(sectionChange(article, "Belleza").eyebrow).toBe(
      "Belleza / PASARELA"
    );
    expect(eyebrowChange(" eventos / DÍA")).toHaveProperty(
      "category",
      "Eventos"
    );
    article.eyebrow = "Especial / Noche";
    expect(sectionChange(article, "Living").eyebrow).toBe(article.eyebrow);
    expect(eyebrowChange(article.eyebrow)).not.toHaveProperty("category");
  });
  it("shows plain text for legacy content and ignores stale formatting", () => {
    const p = { ...makeBlock("paragraph"), content: "Dos" };
    expect(textRuns(p)).toEqual([{ text: "Dos" }]);
    expect(textRuns({ ...p, runs: [{ text: "Otro", italic: true }] })).toEqual([
      { text: "Dos" },
    ]);
    const runs = [{ text: "Do", bold: true }, { text: "s" }];
    expect(textRuns({ ...p, runs })).toEqual(runs);
  });
  it("limits links to supported protocols", () => {
    expect(safeLink("https://example.org")).toBe("https://example.org/");
    expect(safeLink("mailto:art@example.org")).toBe("mailto:art@example.org");
    for (const link of [
      "javascript:alert(1)",
      "data:text/html,hello",
      "file:///tmp",
      "bad url",
    ])
      expect(safeLink(link)).toBeUndefined();
  });
  const image = makeBlock("image");
  const text = makeBlock("paragraph");
  const grid = {
    ...makeBlock("grid"),
    gridColumns: { left: [image.id], right: [] },
  };
  it("moves visible blocks without disturbing grid children", () => {
    const blocks = [grid, image, text];
    const moved = reorder(blocks, text.id, -1);
    expect(rootBlocks(moved)).toEqual([text, grid]);
    expect(rootBlocks(blocks)).toEqual([grid, text]);
    expect(reorder(moved, text.id, -1)).toBe(moved);
    expect(reorder(moved, image.id, 1)).toBe(moved);
  });
  it("duplicates a grid with its own children", () => {
    const { id, blocks } = duplicate([grid, image], grid);
    expect(rootBlocks(blocks).map(b => b.id)).toEqual([grid.id, id]);
    const child = blocks.find(b => b.id === id)?.gridColumns?.left[0];
    expect(child).not.toBe(image.id);
    expect(blocks.find(b => b.id === child)).toMatchObject({ type: "image" });
  });
  it("restores content without changing identity, permissions or publication", () => {
    const changes = revisionContent({
      ...createArticle("Andrea"),
      title: "Reportaje",
      scheduledAt: "2026-01-01",
    });
    expect(changes.title).toBe("Reportaje");
    for (const key of [
      "id",
      "slug",
      "authorId",
      "status",
      "isVisible",
      "isFeatured",
      "publishedAt",
      "scheduledAt",
      "updatedAt",
    ])
      expect(changes).not.toHaveProperty(key);
  });
  it("only releases scheduled drafts once due, retaining original publication dates", () => {
    const scheduledAt = "2026-08-02T12:00:00.000Z";
    const due = Date.parse(scheduledAt);
    const draft = { ...createArticle("Julia"), scheduledAt };
    expect(scheduledDemo(draft, due - 1)).toBe(draft);
    expect(scheduledDemo(draft, due)).toMatchObject({
      status: "published",
      publishedAt: scheduledAt,
      scheduledAt: undefined,
    });
    expect(
      scheduledDemo({ ...draft, publishedAt: "2026-01-01" }, due).publishedAt
    ).toBe("2026-01-01");
    expect(
      scheduledDemo({ ...draft, scheduledAt: "invalid" }, due).status
    ).toBe("draft");
    expect(
      scheduledDemo({ ...draft, scheduledAt: undefined }, due).status
    ).toBe("draft");
  });
});
