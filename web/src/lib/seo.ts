import { CATEGORY_NAMES, PRICE_UNIT_NAMES, dateRange, money, placeLabel, shortPlaceLabel } from "@/lib/format";
import { SPORT_NAMES, type Listing, type ProgramDetail, type Sport, type Venue } from "@/lib/sports";

// What search results and screen readers are told about a page: its title, a trip's description, and
// what its photos are of.

// About what a search result shows before it cuts a title or a description off.
export const TITLE_MAX = 60;
const DESCRIPTION_MAX = 155;
const BRAND = " | Court Trips";

// "Padel camps | Court Trips", or just the name when the brand would push it past what's shown
// (search results print the site's name above the title anyway).
export const withBrand = (name: string) => (name.length + BRAND.length <= TITLE_MAX ? name + BRAND : name);

const plain = (s: string) =>
  ` ${s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;

// The title of a trip's or a resort's page: its name, then as much of its place as fits. A name that
// already says where ("Pickleball camp in Raleigh, North Carolina") only gains what it leaves out.
export function placedTitle(name: string, where: Pick<Listing, "place" | "country">) {
  // a name too long by itself gives up the region at its end ("… camp in Medfield, Massachusetts")
  const region = placeLabel(where).split(", ").find((part) => name.endsWith(`, ${part}`));
  if (name.length > TITLE_MAX && region) return name.slice(0, -region.length - 2);
  // or the coaches it lists there ("… at Sandals La Toc with Mary Helen Atkins and Jodie Merrill")
  const beforeCoaches = name.match(/^(.+) with \p{Lu}/u)?.[1];
  if (name.length > TITLE_MAX && beforeCoaches) return placedTitle(beforeCoaches, where);
  const has = (part: string) => plain(name).includes(plain(part));
  const parts = placeLabel(where).split(", ");
  const missing = (label: string) => label.split(", ").filter((part) => !has(part)).join(", ");
  const full = [missing(placeLabel(where)), missing(shortPlaceLabel(where))].filter(Boolean).map((place) => `${name}, ${place}${BRAND}`);
  // without room for all of it, the town alone, ahead of the brand; failing that, the country
  const [town, country] = [`${name}, ${parts[0]}`, `${name}, ${parts[parts.length - 1]}`];
  const short = parts.some(has) ? [] : [town + BRAND, town, country + BRAND, country];
  return [...full, ...short, name + BRAND].find((title) => title.length <= TITLE_MAX) ?? name;
}

const sportsOf = (sports: string[]) =>
  sports
    .map((s) => SPORT_NAMES[s as Sport] ?? s)
    .join(" and ")
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());

// "Padel camp"
const kindOf = (t: Pick<Listing, "sports" | "category">) => `${sportsOf(t.sports)} ${CATEGORY_NAMES[t.category].toLowerCase()}`;

// Whole sentences of `text` that fit in `room`, else as many words as do.
function excerpt(text: string, room: number) {
  if (room < 30) return "";
  let kept = "";
  for (const sentence of text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?](?=\S)[^.!?]*)*[.!?]*\s*/g) ?? []) {
    if ((kept + sentence).trimEnd().length > room) break;
    kept += sentence;
  }
  if (kept) return kept.trimEnd();
  const words = text.slice(0, room - 1).replace(/\s+\S*$/, "").replace(/[,;:\s]+$/, "");
  return words ? `${words}…` : "";
}

// What a trip is, where, when and from how much, then the start of its own description: no two trips
// share one. "Pickleball camp in Raleigh, North Carolina, United States, 10–12 Apr 2027, from $695 per person."
export function tripDescription(program: ProgramDetail) {
  const [first, ...more] = program.sessions;
  const prices = program.sessions.flatMap((s) => (s.price == null ? [] : [s.price]));
  const low = prices.length ? Math.min(...prices) : program.priceMin;
  const facts = [
    `${kindOf(program)} in ${placeLabel(program)}`,
    first && dateRange({ ...first, scheduleNotes: null }) + (more.length ? ` and ${more.length} more ${more.length === 1 ? "date" : "dates"}` : ""),
    low != null && program.currency && `from ${money(low, program.currency)}${program.priceUnit ? ` ${PRICE_UNIT_NAMES[program.priceUnit]}` : ""}`,
  ]
    .filter(Boolean)
    .join(", ");
  const lead = `${facts}. Run by ${program.organizer}.`;
  return [lead, excerpt(program.description, DESCRIPTION_MAX - lead.length - 1)].filter(Boolean).join(" ");
}

// Photo descriptions. Nobody has captioned the photos, so these say which trip or venue one shows, not
// what's in the frame.

// "Padel camp at M3 Padel Academy, Madrid, Spain"
export const tripAlt = (t: Pick<Listing, "sports" | "category" | "place" | "country"> & { venueName?: string | null }) =>
  `${kindOf(t)} ${t.venueName ? `at ${t.venueName},` : "in"} ${placeLabel(t)}`;

// "Sani Resort in Kassandra, Halkidiki, Greece, with clay tennis courts"
export function venueAlt(venue: Pick<Venue, "name" | "place" | "country" | "courts">) {
  const courts = [...new Set(venue.courts.map((c) => [c.surface?.toLowerCase(), c.sport].filter(Boolean).join(" ")))];
  return `${venue.name} in ${placeLabel(venue)}${courts.length ? `, with ${courts.join(" and ")} courts` : ""}`;
}
