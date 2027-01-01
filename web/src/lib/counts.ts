import type { Listing } from "@/lib/sports";

// The headline numbers, worked out the same way wherever they're shown: each trip once, and every date
// that hasn't ended. `tiles` are the trips on the page (one tile per date still to start); `underway`
// (src/lib/db.ts getUnderway) adds the dates of those trips that are in progress today.
export type TripCounts = { trips: number; dates: number; countries: number };

export function tripCounts(tiles: Listing[], underway: Listing[]): TripCounts {
  const slugs = new Set(tiles.map((t) => t.programSlug));
  const dates = [...tiles.filter((t) => t.start), ...underway.filter((t) => slugs.has(t.programSlug))];
  return {
    trips: slugs.size,
    dates: dates.length,
    countries: new Set(tiles.map((t) => t.country).filter(Boolean)).size,
  };
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

// "116 trips · 303 upcoming dates · 28 countries"
export const countLine = ({ trips, dates, countries }: TripCounts) =>
  [plural(trips, "trip", "trips"), plural(dates, "upcoming date", "upcoming dates"), plural(countries, "country", "countries")].join(" · ");
