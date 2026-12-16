import { expect, it } from "vitest";
import { bylinePath, emptyPersonDetails } from "./masthead";

const person = { ...emptyPersonDetails(), id: "1", name: "Snow", image: "", slug: "snow", byline: "Ana Díaz" };
const group = { id: "writers", role: "Equipo", people: [person] };

it("links explicit signatures and follows profile URL changes", () => {
  expect(bylinePath([group], "  ANA   Díaz ")).toBe("/masthead/snow");
  expect(bylinePath([{ ...group, people: [{ ...person, slug: "nueva" }] }], "Ana Díaz")).toBe("/masthead/nueva");
});

it("leaves missing, unconfigured and ambiguous signatures as text", () => {
  expect(bylinePath([], "Ana Díaz")).toBeNull();
  expect(bylinePath([group], "Snow")).toBeNull();
  expect(bylinePath([group, group], "Ana Díaz")).toBeNull();
  expect(bylinePath([{ ...group, people: [{ ...person, byline: "" }] }], "")).toBeNull();
});
