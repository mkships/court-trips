// Which trips a trip's page suggests (src/lib/similar.ts).
import { expect, it } from "vitest";
import { similarTrips } from "@/lib/similar";
import type { Listing } from "@/lib/sports";

const tile = (programSlug: string, country: string, priceFrom: number | null, over: Partial<Listing> = {}) =>
  ({ key: programSlug, programSlug, sports: ["tennis"], country, priceFrom, currency: "EUR", start: "2099-05-01", end: "2099-05-04", status: "available", ...over }) as Listing;
const program = { slug: "me", sports: ["tennis"], country: "Spain", priceMin: 500, currency: "EUR", sessions: [] };
const slugs = (listings: Listing[]) => similarTrips(program, listings, { EUR: 1, USD: 1.1 }).map((t) => t.programSlug);

it("puts the same country first, then the continent, then the closest price", () => {
  expect(
    slugs([
      tile("mexico-far", "Mexico", 5000), tile("mexico-near", "Mexico", 550), tile("greece", "Greece", 900), tile("spain-unpriced", "Spain", null),
      tile("spain", "Spain", 2000), tile("me", "Spain", 500),
    ]),
  ).toEqual(["spain", "spain-unpriced", "greece", "mexico-near", "mexico-far"]);
});

it("leaves out other sports and sold-out trips, and stops at six", () => {
  expect(slugs([tile("padel", "Spain", 500, { sports: ["padel"] }), tile("full", "Spain", 500, { status: "sold_out" })])).toEqual([]);
  expect(slugs(Array.from({ length: 9 }, (_, i) => tile(`t${i}`, "Spain", 500 + i)))).toHaveLength(6);
});
