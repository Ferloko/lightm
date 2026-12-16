import { expect, it } from "vitest";
import { source, spread, totals, type Count } from "./audience";

it("classifies traffic without retaining the referring address", () => {
  expect(source("https://www.instagram.com/id?name=x", "light.test")).toBe("social");
  expect(source("https://light.test/archivo", "light.test")).toBe("internal");
  expect(source("https://google.es/search?q=x", "light.test")).toBe("search");
  expect(source("", "light.test")).toBe("direct");
  expect(source("https://notinstagram.com/", "light.test")).toBe("other");
});
it("keeps the cover, last page and mobile pages single", () => {
  expect(spread(0, 6, false)).toEqual([1]);
  expect(spread(1, 6, false)).toEqual([2, 3]);
  expect(spread(1, 6, true)).toEqual([2]);
  expect(spread(5, 6, false)).toEqual([6]);
});
it("excludes external readers from time and completion", () => {
  const row = (metric: Count["metric"], amount: number) => ({ volume: "03", metric, amount, detail: "" });
  expect(totals([row("external", 4)])).toMatchObject({ opens: 4, seconds: null, completion: null });
  expect(totals([row("open", 2), row("external", 4), row("seconds", 90), row("finish", 1)])).toMatchObject({
    opens: 6,
    seconds: 45,
    completion: 50,
  });
});
