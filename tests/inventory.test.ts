import { describe, expect, it } from "vitest";
import { ROOMS, catalog, rooms, searchCatalog } from "../src/lib/inventory";

describe("item list", () => {
  it("has unique ids and only known rooms", () => {
    expect(new Set(catalog.map((c) => c.id)).size).toBe(catalog.length);
    for (const c of catalog) expect(ROOMS as readonly string[]).toContain(c.room);
    expect(rooms[0]).toBe("Bedroom");
  });
  it("finds items by everyday words across rooms", () => {
    const names = (q: string) => searchCatalog(q).map((c) => c.id);
    expect(names("couch")).toContain("sofa-3");
    expect(names("telly")).toEqual(["tv", "tv-55", "tv-65", "tv-75"]);
    expect(names("fridge")).toEqual(expect.arrayContaining(["fridge", "fridge-bar", "comm-fridge-2"]));
    expect(names("commercial fridge")).not.toContain("fridge");
    expect(names("trampoline")).toHaveLength(2);
    expect(names("helicopter")).toHaveLength(0);
  });
});
