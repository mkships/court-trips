import { CURRENCIES, convert, type Rates } from "@/lib/currency";
import type { Listing, Sport, Trip, Venue } from "@/lib/sports";
import { SPORTS } from "@/lib/sports";

// One set of filter rules for the search bar's counts and the /search page.

// `max` is an amount and its currency ("1500EUR"); `operator` is the operator's name; `sort` is an order, not a filter.
export type SearchKey = "where" | "month" | "level" | "format" | "courts" | "max" | "operator" | "sort";
export type SearchValues = Partial<Record<SearchKey, string>>;

// Does a tile pass every chosen filter except `skip`? The bar uses `skip` so each panel's
// counts reflect the other choices (pick Greece, and the month cards count only Greek trips).
// Typed places match loosely, so "greece" or "gree" still finds Greece.
const inPlace = (country: string | null, where: string) => !!country?.toLowerCase().includes(where.trim().toLowerCase());

export function matchesTile(t: Listing, v: SearchValues, skip?: SearchKey) {
  if (skip !== "where" && v.where && !inPlace(t.country, v.where)) return false;
  if (skip !== "month" && v.month && !t.start?.startsWith(v.month)) return false;
  if (
    skip !== "level" &&
    v.level &&
    !t.level.includes(v.level as Listing["level"][number]) &&
    !t.level.includes("all levels")
  )
    return false;
  if (skip !== "format" && v.format && t.category !== v.format) return false;
  if (skip !== "operator" && v.operator && t.organizer !== v.operator) return false;
  return true;
}

// "1500EUR" -> { amount: 1500, currency: "EUR" }; null for anything else
export function parseMax(value: string | undefined) {
  const [, digits, currency] = value?.match(/^([1-9]\d{0,8})([A-Z]{3})$/) ?? [];
  return CURRENCIES.some(([code]) => code === currency) ? { amount: Number(digits), currency } : null;
}

// Does a date cost no more than the chosen maximum? Null when it can't be compared: no listed price,
// or no exchange rate. Kept out of matchesTile because it needs the day's rates.
export function withinMax(t: Listing, max: NonNullable<ReturnType<typeof parseMax>>, rates: Rates | null) {
  const price = t.priceFrom == null || !t.currency ? null : convert(t.priceFrom, t.currency, max.currency, rates);
  return price == null ? null : price <= max.amount;
}

// Cheapest first, compared in euros; trips without a price we can compare go last, soonest first.
export function cheapestFirst(trips: Trip[], rates: Rates | null) {
  const euros = (t: Trip) => (t.priceFrom == null || !t.currency ? null : convert(t.priceFrom, t.currency, "EUR", rates)) ?? Infinity;
  const priced = trips.map((trip) => ({ trip, price: euros(trip) }));
  return priced.sort((a, b) => (a.price === b.price ? 0 : a.price - b.price)).map(({ trip }) => trip);
}

export function matchesVenue(venue: Venue, sport: Sport, v: SearchValues) {
  if (v.where && !inPlace(venue.country, v.where)) return false;
  if (v.courts && !venue.courts.some((c) => c.sport === sport && c.surface === v.courts)) return false;
  return true;
}

type RawParams = Record<string, string | string[] | undefined>;
const one = (p: RawParams, key: string) => {
  const value = p[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
};

export function parseSearch(p: RawParams) {
  const sport = SPORTS.find((s) => s === one(p, "sport")) ?? "tennis";
  const values: SearchValues = {};
  for (const key of ["where", "month", "level", "format", "courts", "max", "operator", "sort"] as const) {
    const value = one(p, key);
    if (value) values[key] = value;
  }
  // a maximum we can't read, or an order we don't offer, would be a filter that does nothing
  if (!parseMax(values.max)) delete values.max;
  if (values.sort !== "price") delete values.sort;
  return { sport, values };
}

// The same search with one filter removed, for the "remove filter" chips.
export const MODE_PATHS = { programs: "/trips", places: "/resorts" } as const;

export function searchHref(sport: Sport, mode: "programs" | "places", values: SearchValues, without?: SearchKey) {
  const q = new URLSearchParams({ sport });
  for (const [k, v] of Object.entries(values)) if (v && k !== without) q.set(k, v);
  return `${MODE_PATHS[mode]}?${q}`;
}
