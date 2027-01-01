import { continentOf } from "@/lib/country-info";
import { convert, type Rates } from "@/lib/currency";
import type { Listing, ProgramDetail, Trip } from "@/lib/sports";
import { groupTrips } from "@/lib/tiles";

// Where else someone reading a trip's page might go: trips in the same sport, those in its country first,
// then the rest of its continent, then anywhere. Within each group the closest in price comes first, then
// the soonest. Trips that are sold out on every date are left out.
export const MAX_SIMILAR = 6;

export function similarTrips(program: Pick<ProgramDetail, "slug" | "sports" | "country" | "priceMin" | "currency" | "sessions">, listings: Listing[], rates: Rates | null): Trip[] {
  const sport = program.sports[0];
  const continent = continentOf(program.country);
  const euros = (amount: number | null, currency: string | null) => (amount == null || !currency ? null : convert(amount, currency, "EUR", rates));
  // the lowest of its upcoming dates, as its card shows it
  const prices = program.sessions.flatMap((s) => (s.price == null ? [] : [s.price]));
  const mine = euros(prices.length ? Math.min(...prices) : program.priceMin, program.currency);

  const nearness = (t: Trip) => (t.country === program.country ? 0 : continent && continentOf(t.country) === continent ? 1 : 2);
  // how many times dearer or cheaper; a trip with no price to compare goes last in its group
  const priceGap = (t: Trip) => {
    const theirs = euros(t.priceFrom, t.currency);
    return mine && theirs ? Math.abs(Math.log(theirs / mine)) : Number.MAX_VALUE;
  };
  return groupTrips(listings.filter((t) => t.sports.includes(sport) && t.programSlug !== program.slug))
    .filter((t) => t.status !== "sold_out")
    .map((trip) => ({ trip, near: nearness(trip), gap: priceGap(trip) }))
    .sort((a, b) => a.near - b.near || a.gap - b.gap)
    .slice(0, MAX_SIMILAR)
    .map(({ trip }) => trip);
}
