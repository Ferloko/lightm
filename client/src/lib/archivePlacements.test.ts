import { expect, it, vi } from "vitest";
import { archivePlacementsKey, saveArchivePlacement, type ArchivePlacement } from "./archivePlacements";
import { getContentSetting, saveContentSetting } from "./contentSettings";

vi.mock("./contentSettings", () => ({
  getContentSetting: vi.fn(),
  saveContentSetting: vi.fn(),
}));

it("añade y quita un Hero sin desmarcar otros ni cambiar las posiciones de Archivo", async () => {
  const first: ArchivePlacement = {
    homeHero: true,
    order: 1,
    homeSelection: false,
    homeFeature: false,
    latest: false,
    mustRead: true,
    spotlight: false,
  };
  const second = { ...first, order: 2, spotlight: true };
  vi.mocked(getContentSetting).mockResolvedValueOnce({ first });
  const both = await saveArchivePlacement("second", second);
  expect(saveContentSetting).toHaveBeenCalledWith(archivePlacementsKey, { first, second });
  vi.mocked(getContentSetting).mockResolvedValueOnce(both);
  const one = await saveArchivePlacement("first", { ...first, homeHero: false });
  expect(one).toEqual({ first: { ...first, homeHero: false }, second });
});
