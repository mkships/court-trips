// The price filter, the operator filter and the price order on /trips (src/lib/filters.ts).
import { expect, it } from "vitest";
import { cheapestFirst, matchesTile, parseMax, parseSearch, searchHref, withinMax } from "@/lib/filters";
import type { Listing, Trip } from "@/lib/sports";

const rates = { EUR: 1, USD: 2 };
const tile = (programSlug: string, priceFrom: number | null, currency = "EUR", organizer = "A") =>
  ({ programSlug, priceFrom, currency, organizer, level: [], sports: ["tennis"] }) as unknown as Trip & Listing;

it("reads a maximum only in a currency we offer", () => {
  expect(parseMax("1500EUR")).toEqual({ amount: 1500, currency: "EUR" });
  for (const bad of [undefined, "1500", "0EUR", "-5EUR", "1500XXX", "1500eur"]) expect(parseMax(bad)).toBeNull();
});

it("compares prices across currencies, and says when it can't", () => {
  const max = { amount: 500, currency: "EUR" };
  expect(withinMax(tile("a", 1000, "USD"), max, rates)).toBe(true);
  expect(withinMax(tile("a", 1001, "USD"), max, rates)).toBe(false);
  expect(withinMax(tile("a", 100, "USD"), max, null)).toBeNull();
  expect(withinMax(tile("a", null), max, rates)).toBeNull();
});

it("puts the cheapest first and unpriced trips last, in the order they came", () => {
  const trips = [tile("none-1", null), tile("eur-600", 600), tile("none-2", null), tile("usd-1000", 1000, "USD")];
  expect(cheapestFirst(trips, rates).map((t) => t.programSlug)).toEqual(["usd-1000", "eur-600", "none-1", "none-2"]);
});

it("filters by operator, and drops values it doesn't understand", () => {
  expect(matchesTile(tile("a", 1), { operator: "B" })).toBe(false);
  expect(matchesTile(tile("a", 1), { operator: "B" }, "operator")).toBe(true);
  expect(parseSearch({ sport: "padel", max: "cheap", sort: "random", operator: "Active Away" })).toEqual({ sport: "padel", values: { operator: "Active Away" } });
  expect(searchHref("padel", "programs", { max: "500EUR", sort: "price" })).toBe("/trips?sport=padel&max=500EUR&sort=price");
});
