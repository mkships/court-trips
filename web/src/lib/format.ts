import type { Listing } from "@/lib/sports";

export const CATEGORY_NAMES: Record<Listing["category"], string> = {
  camp: "Camp",
  clinic: "Clinic",
  social_getaway: "Getaway",
};

const LEVEL_ORDER = ["beginner", "intermediate", "advanced"] as const;

export const ALL_LEVELS = "All levels";

// Short enough for a card chip: "All levels", "Advanced", "Intermediate+", "Up to intermediate"
export function levelLabel(level: Listing["level"]) {
  const steps = LEVEL_ORDER.filter((l) => level.includes(l));
  if (level.includes("all levels") || steps.length === LEVEL_ORDER.length || steps.length === 0) return ALL_LEVELS;
  if (steps.length === 1) return steps[0][0].toUpperCase() + steps[0].slice(1);
  return steps[0] === "beginner" ? `Up to ${steps[steps.length - 1]}` : `${steps[0][0].toUpperCase()}${steps[0].slice(1)}+`;
}

export function placeLabel({ place, country }: Pick<Listing, "place" | "country">) {
  if (!place) return country ?? "";
  if (!country || country.startsWith(place)) return place;
  return `${place}, ${country}`;
}

// Cards have one line for the place, so long country names get their usual short form.
const SHORT_COUNTRIES: Record<string, string> = { "United States": "US", "United Kingdom": "UK", "United Arab Emirates": "UAE" };
export function shortPlaceLabel({ place, country }: Pick<Listing, "place" | "country">) {
  return placeLabel({ place, country: country ? (SHORT_COUNTRIES[country] ?? country) : country });
}

const day = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });

// "24–29 Oct 2026", "22 Apr – 1 May 2027", "28 Dec 2026 – 3 Jan 2027"
// Undated programs show their schedule note ("Held each November; 2027 dates to be announced").
export function dateRange({ start, end, scheduleNotes }: Pick<Listing, "start" | "end" | "scheduleNotes">) {
  if (!start) return scheduleNotes?.trim() || "Dates on request";
  if (!end || end === start) return day(start, { day: "numeric", month: "short", year: "numeric" });
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const sameMonth = sameYear && start.slice(5, 7) === end.slice(5, 7);
  const to = day(end, { day: "numeric", month: "short", year: "numeric" });
  if (sameMonth) return `${Number(start.slice(8))}–${to}`;
  return `${day(start, sameYear ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" })} – ${to}`;
}

// "28 December 2026"
export const longDay = (iso: string) => day(iso, { day: "numeric", month: "long", year: "numeric" });

// "12 May": a date chip on a trip card (the full range is in its tooltip)
export const shortDay = (iso: string) => day(iso, { day: "numeric", month: "short" });

// "24–29 Oct", "22 Apr – 1 May": a range under a heading that gives its month and year
export const shortRange = ({ start, end }: { start: string; end: string }) => dateRange({ start, end, scheduleNotes: null }).replace(/ \d{4}/g, "");

// "2027-04" -> "April 2027"
export const monthName = (month: string) => day(`${month}-01`, { month: "long", year: "numeric" });

// How a date's availability is named and dotted, wherever dates are listed.
export const SESSION_STATUS = {
  available: { label: "Available", dot: "bg-ok" },
  waitlist: { label: "Waitlist only", dot: "bg-warn" },
  sold_out: { label: "Sold out", dot: "bg-ink-soft/50" },
} as const;

export const PRICE_UNIT_NAMES: Record<NonNullable<Listing["priceUnit"]>, string> = {
  per_person: "per person",
  per_person_sharing: "per person, sharing a room",
};

export const STAY_NAMES = {
  on_site_resort: "Stay on site",
  partner_hotel: "Partner hotel",
  villa: "Villa",
  self_arranged: "Arrange your own stay",
  not_included: "No accommodation",
} as const;

// "6:1" -> "6 players per coach"; "8:1+" -> "8+ players per coach"
export function ratioLabel(ratio: string) {
  const [players] = ratio.split(":");
  return `${players}${ratio.endsWith("+") ? "+" : ""} players per coach`;
}

export function money(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

export function nights(start: string, end: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000);
}

// "3 nights" for a trip with a stay, "1 day" or "3 days" otherwise
export function tripLength(stay: keyof typeof STAY_NAMES | null, { start, end }: { start: string; end: string }) {
  const n = nights(start, end);
  if (stay && stay !== "self_arranged" && stay !== "not_included" && n > 0) return `${n} ${n === 1 ? "night" : "nights"}`;
  return `${n + 1} ${n === 0 ? "day" : "days"}`;
}

export const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");
