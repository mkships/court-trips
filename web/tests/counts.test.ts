// The headline numbers (src/lib/counts.ts).
import { expect, it } from "vitest";
import { countLine, tripCounts } from "@/lib/counts";
import type { Listing } from "@/lib/sports";

const tile = (programSlug: string, start: string | null, country = "Spain") => ({ key: `${programSlug}@${start}`, programSlug, start, country }) as Listing;

it("counts a trip once, its dates still to start and those in progress", () => {
  const tiles = [tile("a", "2099-01-02"), tile("a", "2099-02-02"), tile("undated", null, "Greece")];
  const underway = [tile("a", "2098-12-30"), tile("undated", "2098-12-31"), tile("filtered-out", "2098-12-31", "Italy")];
  expect(tripCounts(tiles, underway)).toEqual({ trips: 2, dates: 4, countries: 2 });
});

it("writes the line with singulars", () => {
  expect(countLine({ trips: 116, dates: 1303, countries: 28 })).toBe("116 trips · 1,303 upcoming dates · 28 countries");
  expect(countLine({ trips: 1, dates: 1, countries: 1 })).toBe("1 trip · 1 upcoming date · 1 country");
});
