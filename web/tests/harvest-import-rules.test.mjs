// What harvest:import does with a program it has seen before (scripts/harvest/import-rules.mjs),
// and how it links a program to its venue (scripts/harvest/venue-link.mjs).
import { describe, expect, it } from "vitest";
import { existingAction, near, planMerge, same, sessionsDiff } from "../scripts/harvest/import-rules.mjs";
import { validate } from "../scripts/harvest/validate.mjs";
import { fullerName, linkVenues, matchVenue, normalize } from "../scripts/harvest/venue-link.mjs";

const NOW = "2026-12-15T10:00:00.000Z";
const LAST_RUN = "2026-12-01T10:00:00.000Z";
const A = "2099-06-01";
const B = "2099-07-01";
const PAST = "2000-01-01";
const session = (start_date, over = {}) => ({ start_date, end_date: start_date, status: "available", price_override: null, booking_url: null, ...over });

describe("near: the 25% price tolerance", () => {
  it.each([
    [1250, 1000, true],
    [750, 1000, true],
    [1251, 1000, false],
    [749, 1000, false],
    [100, 0, false],
    [null, 1000, false],
    [1000, null, false],
  ])("%s against %s → %s", (a, b, expected) => {
    expect(near(a, b)).toBe(expected);
  });
});

describe("same", () => {
  it("treats null and undefined alike and compares arrays by value", () => {
    expect(same(null, undefined)).toBe(true);
    expect(same(["tennis"], ["tennis"])).toBe(true);
    expect(same(["tennis", "padel"], ["padel", "tennis"])).toBe(false);
  });
});

describe("existingAction", () => {
  const program = (over) => ({ status: "draft", needs_review: true, last_seen_at: LAST_RUN, scraped_at: LAST_RUN, updated_at: LAST_RUN, ...over });

  it("skips archived programs", () => {
    expect(existingAction(program({ status: "archived" }))).toBe("archived");
  });

  it("replaces a draft nobody has edited", () => {
    expect(existingAction(program())).toBe("replace");
    // the import's own timestamps can differ by a moment
    expect(existingAction(program({ updated_at: "2026-12-01T10:00:01.500Z" }))).toBe("replace");
  });

  it("merges into a draft a person has saved since the last run", () => {
    expect(existingAction(program({ updated_at: "2026-12-02T09:00:00.000Z" }))).toBe("merge");
  });

  it("merges into a live program, even an untouched one", () => {
    expect(existingAction(program({ status: "active", needs_review: false }))).toBe("merge");
    expect(existingAction(program({ status: "sold_out", needs_review: false }))).toBe("merge");
  });

  it("replaces an active program still waiting for review", () => {
    expect(existingAction(program({ status: "active", needs_review: true }))).toBe("replace");
  });

  it("falls back to scraped_at when there's no last_seen_at", () => {
    expect(existingAction(program({ last_seen_at: null, updated_at: LAST_RUN }))).toBe("replace");
  });
});

describe("sessionsDiff", () => {
  it("sees no change when the dates are the same", () => {
    expect(sessionsDiff([session(A)], [session(A)])).toMatchObject({ changed: false, safe: true });
  });

  it("applies a new date straight away", () => {
    expect(sessionsDiff([session(A)], [session(A), session(B)])).toMatchObject({ changed: true, safe: true });
  });

  it("applies a change of availability or booking link straight away", () => {
    expect(sessionsDiff([session(A)], [session(A, { status: "sold_out" })])).toMatchObject({ changed: true, safe: true });
    expect(sessionsDiff([session(A)], [session(A, { booking_url: "https://example.com/a" })])).toMatchObject({ changed: true, safe: true });
  });

  it("proposes a removed date", () => {
    expect(sessionsDiff([session(A), session(B)], [session(A)])).toMatchObject({ changed: true, safe: false });
  });

  it("proposes a changed end date", () => {
    expect(sessionsDiff([session(A)], [session(A, { end_date: "2099-06-05" })])).toMatchObject({ changed: true, safe: false });
  });

  it("applies a date's own price within 25%, proposes a bigger move", () => {
    const old = [session(A, { price_override: 1000 })];
    expect(sessionsDiff(old, [session(A, { price_override: 1200 })])).toMatchObject({ changed: true, safe: true });
    expect(sessionsDiff(old, [session(A, { price_override: 1300 })])).toMatchObject({ changed: true, safe: false });
  });

  it("applies a date's first own price", () => {
    expect(sessionsDiff([session(A)], [session(A, { price_override: 5000 })])).toMatchObject({ changed: true, safe: true });
  });

  it("ignores past dates the new reading no longer shows", () => {
    const diff = sessionsDiff([session(PAST), session(A)], [session(A)]);
    expect(diff).toMatchObject({ changed: false, safe: true });
    expect(diff.upcoming.map((s) => s.start_date)).toEqual([A]);
  });
});

describe("planMerge: a live or hand-edited program", () => {
  // a new reading run through the same validation the import uses
  const reading = (over = {}) =>
    validate({
      meta: { slug: "algarve-tennis-week", source_url: "https://example.com/camps", listing_url: "https://example.com/camps" },
      core_identity: { title: "Algarve Tennis Week", organizer: "Example Tennis", booking_url: "https://example.com/book" },
      categorization: { racket_sport: ["tennis"], category: "camp", level: ["intermediate"] },
      location: { country: "Portugal" },
      pricing: { price_min: 1000, price_max: 1000, currency: "EUR" },
      sessions: [{ start_date: A }],
      ...over,
    }).record;

  // the row as the database returns it for the same reading, numeric columns as text
  const row = (r, over = {}) => ({
    ...Object.fromEntries(Object.entries(r).filter(([k]) => !["sessions", "images", "slug"].includes(k))),
    price_min: r.price_min == null ? null : String(r.price_min),
    price_max: r.price_max == null ? null : String(r.price_max),
    sessions_json: r.sessions,
    ...over,
  });

  it("changes nothing when the reading matches", () => {
    const r = reading();
    const plan = planMerge(row(r), r, NOW);
    expect(plan).toMatchObject({ safe: {}, fields: {}, pending: null, proposes: false, applied: false });
  });

  it("compares prices stored as text as numbers", () => {
    const r = reading();
    expect(planMerge(row(r, { price_min: "1000.00", price_max: "1000.00" }), r, NOW).applied).toBe(false);
  });

  it("applies a price that moved less than 25%", () => {
    const r = reading({ pricing: { price_min: 1100, price_max: 1100, currency: "EUR" } });
    const plan = planMerge(row(reading()), r, NOW);
    expect(plan.safe).toEqual({ price_min: 1100, price_max: 1100 });
    expect(plan).toMatchObject({ proposes: false, applied: true });
  });

  it("proposes a price that moved more than 25%", () => {
    const r = reading({ pricing: { price_min: 2000, price_max: 2000, currency: "EUR" } });
    const plan = planMerge(row(reading()), r, NOW);
    expect(plan.safe).toEqual({});
    expect(plan.pending.fields).toEqual({ price_min: { from: 1000, to: 2000 }, price_max: { from: 1000, to: 2000 } });
  });

  it("fills a price that was empty", () => {
    const plan = planMerge(row(reading(), { price_min: null, price_max: null }), reading(), NOW);
    expect(plan.safe).toEqual({ price_min: 1000, price_max: 1000 });
  });

  it("proposes a new title rather than applying it", () => {
    const r = reading({ core_identity: { title: "Algarve Tennis Week 2027", organizer: "Example Tennis", booking_url: "https://example.com/book" } });
    const plan = planMerge(row(reading()), r, NOW);
    expect(plan.safe).toEqual({});
    expect(plan.pending).toEqual({ foundAt: NOW, fields: { title: { from: "Algarve Tennis Week", to: "Algarve Tennis Week 2027" } } });
  });

  it("fills only-when-empty fields, and never overwrites a person's value", () => {
    const r = reading({ location: { country: "Portugal", lat: 37.1, lng: -8.1 } });
    expect(planMerge(row(reading(), { lat: null, lng: null }), r, NOW).safe).toEqual({ lat: 37.1, lng: -8.1 });
    expect(planMerge(row(reading(), { lat: 40, lng: -8 }), r, NOW).safe).toEqual({});
  });

  it("treats an empty object or list as empty", () => {
    const r = reading({ categorization: { racket_sport: ["tennis"], category: "camp", level: ["intermediate"], theme: ["group"] } });
    expect(planMerge(row(reading(), { theme: [] }), r, NOW).safe).toEqual({ theme: ["group"] });
  });

  it("applies a new date and proposes a removed one", () => {
    const added = reading({ sessions: [{ start_date: A }, { start_date: B }] });
    expect(planMerge(row(reading()), added, NOW)).toMatchObject({ proposes: false, applied: true, diff: { changed: true, safe: true } });

    const removed = planMerge(row(added), reading(), NOW);
    expect(removed.proposes).toBe(true);
    expect(removed.pending.sessions.from.map((s) => s.start_date)).toEqual([A, B]);
    expect(removed.pending.sessions.to.map((s) => s.start_date)).toEqual([A]);
  });
});

describe("venue matching", () => {
  it("normalizes names so small differences don't matter", () => {
    expect(normalize("Hyatt Regency Vilamoura, Algarve")).toBe(normalize("hyatt regency vilamoura algarve"));
    expect(normalize("The Sani Resort & Spa")).toBe("sani");
    expect(normalize("Hôtel Côte")).toBe("cote");
  });

  const venues = [
    { id: 1, name: "Sani Resort", aliases: [], country: "Greece" },
    { id: 2, name: "La Manga Club", aliases: ["La Manga Tennis Centre"], country: "Spain" },
    { id: 3, name: "Sani Resort", aliases: [], country: "Cyprus" },
  ];

  it("matches by name or alias within the same country", () => {
    expect(matchVenue("Sani Resort", "Greece", venues)?.id).toBe(1);
    expect(matchVenue("Sani Resort", "Cyprus", venues)?.id).toBe(3);
    expect(matchVenue("La Manga Tennis Centre", "Spain", venues)?.id).toBe(2);
  });

  it("matches a longer form of the same name", () => {
    expect(matchVenue("La Manga Club Murcia", "Spain", venues)?.id).toBe(2);
  });

  it("matches a short name's longer forms", () => {
    expect(matchVenue("Sani Resort Halkidiki", "Greece", venues)?.id).toBe(1);
    expect(matchVenue("The Sani Resort, Halkidiki", "Greece", venues)?.id).toBe(1);
    // and the other way round: a venue saved under the longer name
    expect(matchVenue("Sani Resort", "Greece", [{ id: 9, name: "Sani Resort Halkidiki", aliases: [], country: "Greece" }])?.id).toBe(9);
  });

  it("doesn't match a short name that only appears inside a longer one", () => {
    const clubs = [{ id: 4, name: "Tennis Club", aliases: [], country: "Spain" }];
    expect(matchVenue("Marbella Tennis Club", "Spain", clubs)).toBeNull();
    expect(matchVenue("Sani", "Greece", [{ id: 5, name: "Sani Beach Hotel", aliases: [], country: "Greece" }])).toBeNull();
  });

  it("doesn't match across countries or on short names", () => {
    expect(matchVenue("Sani Resort", "Portugal", venues)).toBeNull();
    expect(matchVenue("La", "Spain", venues)).toBeNull();
    expect(matchVenue("", "Spain", venues)).toBeNull();
  });
});

describe("venue names: the fuller one becomes the main name", () => {
  const sani = { name: "Sani Resort" };

  it("picks a listing's longer form of the venue's name", () => {
    expect(fullerName(sani, "Sani Resort Halkidiki")).toBe("Sani Resort Halkidiki");
    expect(fullerName(sani, "The Sani Resort Halkidiki ")).toBe("The Sani Resort Halkidiki");
    expect(fullerName({ name: "Vilamoura Tennis Centre" }, "Hyatt Regency Vilamoura Tennis Centre")).toBe("Hyatt Regency Vilamoura Tennis Centre");
  });

  it("keeps the venue's name when the listing's is the same or shorter", () => {
    expect(fullerName(sani, "Sani Resort")).toBeNull();
    expect(fullerName(sani, "sani resort")).toBeNull();
    expect(fullerName({ name: "Sani Resort Halkidiki" }, "Sani Resort")).toBeNull();
    expect(fullerName(sani, "Sanitas Resort Halkidiki")).toBeNull();
  });

  // a stand-in for the neon() client: answers the two selects, records every write
  const fakeSql = (venues, programs) => {
    const writes = [];
    const sql = (strings, ...values) => {
      const text = strings.join("?").trim();
      if (text.startsWith("select") && text.includes("from venues")) return Promise.resolve(structuredClone(venues));
      if (text.startsWith("select") && text.includes("from programs")) return Promise.resolve(programs);
      writes.push({ text: text.replace(/\s+/g, " ").trim(), values });
      return Promise.resolve([]);
    };
    return { sql, writes };
  };
  const venueRow = { id: "v1", slug: "sani-resort", name: "Sani Resort", aliases: [], country: "Greece", status: "active" };
  const programRow = (slug, venue_name) => ({ id: slug, slug, title: slug, venue_name, country: "Greece", city_region: null, sports: ["tennis"], lat: null, lng: null });

  it("renames the venue, keeps the old name as another name, and links the program", async () => {
    const { sql, writes } = fakeSql([venueRow], [programRow("sani-week", "Sani Resort Halkidiki")]);
    const result = await linkVenues(sql, { write: true });
    expect(result.renamed).toEqual(["Sani Resort → Sani Resort Halkidiki (/admin/venues/sani-resort)"]);
    expect(result.linked).toEqual(['sani-week: "Sani Resort Halkidiki" → Sani Resort Halkidiki']);
    expect(writes[0].text).toMatch(/^update venues set name =/);
    expect(writes[0].values.slice(0, 2)).toEqual(["Sani Resort Halkidiki", ["Sani Resort"]]);
    expect(writes[1].text).toMatch(/^update programs set venue_id =/);
  });

  it("doesn't flip between two longer names", async () => {
    const { sql } = fakeSql([venueRow], [programRow("a", "Sani Resort Halkidiki"), programRow("b", "Sani Resort Greece"), programRow("c", "Sani Resort")]);
    const result = await linkVenues(sql, { write: false });
    expect(result.renamed).toHaveLength(1);
    expect(result.linked).toHaveLength(3);
  });

  it("changes nothing in a report-only run", async () => {
    const { sql, writes } = fakeSql([venueRow], [programRow("sani-week", "Sani Resort Halkidiki")]);
    expect((await linkVenues(sql, { write: false })).renamed).toHaveLength(1);
    expect(writes).toEqual([]);
  });
});
