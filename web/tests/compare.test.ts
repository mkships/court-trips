import { describe, expect, it } from "vitest";
import { compareHref, comparedSlugs, lengths, priceFrom } from "@/lib/compare";
import type { ProgramDetail } from "@/lib/sports";

const date = (start: string, end: string, price: number | null = null) => ({ start, end, price, status: "available" as const, bookingUrl: null });
const program = (fields: Partial<ProgramDetail>) => ({ sessions: [], priceMin: null, accommodation: null, ...fields }) as ProgramDetail;

describe("compare addresses", () => {
  it("lists each trip once, in order, and four at most", () => {
    expect(comparedSlugs(undefined)).toEqual([]);
    expect(comparedSlugs("a")).toEqual(["a"]);
    expect(comparedSlugs(["b", "a", "b", "", "c", "d", "e"])).toEqual(["b", "a", "c", "d"]);
  });
  it("reads back what it writes", () => {
    const href = compareHref(["a-trip", "b-trip"]);
    expect(href).toBe("/compare?t=a-trip&t=b-trip");
    expect(comparedSlugs(new URLSearchParams(href.split("?")[1]).getAll("t"))).toEqual(["a-trip", "b-trip"]);
    expect(compareHref([])).toBe("/compare");
  });
});

describe("what the comparison works out", () => {
  it("takes the lowest upcoming price, else the trip's own", () => {
    expect(priceFrom(program({ priceMin: 500, sessions: [date("2027-05-01", "2027-05-04", 900), date("2027-06-01", "2027-06-04", 700)] }))).toBe(700);
    expect(priceFrom(program({ priceMin: 500 }))).toBe(500);
    expect(priceFrom(program({ sessions: [date("2027-05-01", "2027-05-04")] }))).toBeNull();
  });
  it("gives each length once, shortest first, in nights only for a stay", () => {
    const sessions = [date("2027-05-01", "2027-05-08"), date("2027-06-01", "2027-06-04"), date("2027-07-01", "2027-07-08")];
    expect(lengths(program({ sessions, accommodation: "on_site_resort" }))).toEqual(["3 nights", "7 nights"]);
    expect(lengths(program({ sessions: [date("2027-05-01", "2027-05-01")], accommodation: "not_included" }))).toEqual(["1 day"]);
    expect(lengths(program({}))).toEqual([]);
  });
});
