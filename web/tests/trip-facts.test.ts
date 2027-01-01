import { describe, expect, it } from "vitest";
import { datesPriced, tripFacts } from "@/lib/trip-facts";

const none = { coachingHours: null, ratio: null, accommodation: null, ratings: {}, surfaces: [] };
const week = { start: "2027-04-17", end: "2027-04-24" };
const text = (p: Partial<Parameters<typeof tripFacts>[0]>, session: typeof week | null = null) =>
  tripFacts({ ...none, ...p }, session).map((f) => [f.value, f.detail].filter(Boolean).join(" "));

describe("tripFacts", () => {
  it("says nothing when nothing is known", () => {
    expect(text({})).toEqual([]);
  });
  it("gives coaching, group size and the stay", () => {
    expect(text({ coachingHours: 22, ratio: "4:1", accommodation: "on_site_resort" }, week)).toEqual([
      "22 hours of coaching",
      "4 players per coach",
      "7 nights staying on site",
    ]);
  });
  it("counts days when the stay isn't part of the trip", () => {
    expect(text({ accommodation: "not_included" }, { start: "2027-01-08", end: "2027-01-10" })).toEqual(["3 days"]);
    expect(text({ accommodation: "villa" }, { start: "2027-01-08", end: "2027-01-08" })).toEqual(["1 day"]);
  });
  it("writes a rating with one end open", () => {
    expect(text({ ratings: { dupr_min: 3, dupr_max: 4.5 } })).toEqual(["DUPR 3–4.5 player rating"]);
    expect(text({ ratings: { ntrp_min: 3.5 } })).toEqual(["NTRP 3.5+ player rating"]);
    expect(text({ ratings: { utr_max: 6 } })).toEqual(["UTR up to 6 player rating"]);
  });
  it("names the courts", () => {
    expect(text({ ratio: "8:1+", surfaces: ["Clay", "Hard"] })).toEqual(["8+ players per coach", "Clay and hard courts"]);
  });
});

describe("datesPriced", () => {
  const date = { ...week, status: "available" as const, bookingUrl: null };
  it("needs an amount and its currency", () => {
    expect(datesPriced({ currency: "USD", sessions: [{ ...date, price: null }, { ...date, price: 599 }] })).toBe(true);
    expect(datesPriced({ currency: "USD", sessions: [{ ...date, price: null }] })).toBe(false);
    expect(datesPriced({ currency: null, sessions: [{ ...date, price: 599 }] })).toBe(false);
  });
});
