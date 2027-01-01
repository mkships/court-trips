// What the "Not included" list says (src/lib/not-included.ts).
import { expect, it } from "vitest";
import { notIncluded } from "@/lib/not-included";

const of = (priceNotes: string | null, over = {}) => notIncluded({ accommodation: null, inclusions: [], priceNotes, ...over });

it("reads plain statements in the price notes", () => {
  expect(of("$575 for three days; lunch and housing not included.")).toEqual(["lunch", "housing"]);
  expect(of("£250 per person. Accommodation and meals are not included.")).toEqual(["accommodation", "meals"]);
  expect(of("From €900 (excluding flights, airport transfers and travel insurance).")).toEqual(["flights", "airport transfers", "travel insurance"]);
});

it("skips anything conditional or unfamiliar instead of guessing", () => {
  expect(of("Flights not included unless you book the package.")).toEqual([]);
  expect(of("Single rooms from £200 extra and flights not included.")).toEqual([]);
  expect(of("Flights included.")).toEqual([]);
  expect(of(null)).toEqual([]);
});

it("adds accommodation from the accommodation type, once", () => {
  expect(of(null, { accommodation: "not_included" })).toEqual(["accommodation"]);
  expect(of("Lunch and housing not included.", { accommodation: "not_included" })).toEqual(["lunch", "housing"]);
  expect(of(null, { accommodation: "self_arranged" })).toEqual([]);
});

it("never repeats something that's listed as included", () => {
  expect(of("Meals not included.", { inclusions: ["Welcome meals"] })).toEqual([]);
  expect(of(null, { accommodation: "not_included", inclusions: ["3 nights at the hotel"] })).toEqual([]);
});
