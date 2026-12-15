// The rules a harvested listing file must meet before harvest:import takes it (scripts/harvest/validate.mjs).
import { describe, expect, it } from "vitest";
import { COUNTRIES, validate, validateVenue } from "../scripts/harvest/validate.mjs";

// dates far enough either side of today that the tests don't age
const FUTURE = "2099-06-01";
const FUTURE_END = "2099-06-07";
const PAST = "2000-01-01";

// a listing that passes with no errors and no warnings
const listing = (over = {}) => {
  const base = {
    meta: { slug: "algarve-tennis-week", source_url: "https://example.com/camps", listing_url: "https://example.com/camps", data_quality_score: 0.8 },
    core_identity: {
      title: "Algarve Tennis Week",
      organizer: "Example Tennis",
      description: "Five mornings of coaching on clay courts, with afternoons free and match play on the last day.",
      booking_url: "https://example.com/book",
    },
    categorization: { racket_sport: ["tennis"], category: "camp", level: ["intermediate"], theme: ["group"] },
    location: { country: "Portugal", city_region: "Algarve", venue_name: "Example Resort" },
    pricing: { price_min: 1200, price_max: 1500, currency: "eur", price_unit: "per_person" },
    sport_specific: { court_surface: ["Clay"], accommodation_type: "on_site_resort", player_to_coach_ratio: "4:1" },
    media: { images: ["https://example.com/court.jpg"] },
    sessions: [{ start_date: FUTURE, end_date: FUTURE_END, status: "available" }],
  };
  for (const [k, v] of Object.entries(over)) base[k] = v && typeof v === "object" && !Array.isArray(v) ? { ...base[k], ...v } : v;
  return base;
};

describe("validate: a good listing", () => {
  it("passes with no errors or warnings", () => {
    const { errors, warnings } = validate(listing(), "algarve-tennis-week.json");
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it("cleans the record up", () => {
    const { record } = validate(listing());
    expect(record.currency).toBe("EUR");
    expect(record.sports).toEqual(["tennis"]);
    expect(record.sessions).toEqual([{ start_date: FUTURE, end_date: FUTURE_END, status: "available", price_override: null, booking_url: null }]);
  });

  it("reads the country list from src/lib/countries.ts", () => {
    expect(COUNTRIES.has("Portugal")).toBe(true);
    expect(COUNTRIES.size).toBeGreaterThan(50);
  });
});

describe("validate: refused (errors)", () => {
  const errorsFor = (over) => validate(listing(over)).errors;

  it.each([
    ["a slug with capitals", { meta: { slug: "Algarve-Week" } }, /meta.slug/],
    ["a missing source_url", { meta: { source_url: "" } }, /source_url/],
    ["a source_url that isn't a web address", { meta: { source_url: "ftp://example.com" } }, /source_url/],
    ["a bad listing_url", { meta: { listing_url: "not a url" } }, /listing_url/],
    ["no title", { core_identity: { title: " " } }, /title is missing/],
    ["no organizer", { core_identity: { organizer: null } }, /organizer is missing/],
    ["a bad booking_url", { core_identity: { booking_url: "example.com/book" } }, /booking_url/],
    ["no sport", { categorization: { racket_sport: [] } }, /racket_sport is empty/],
    ["an unknown sport", { categorization: { racket_sport: ["squash"] } }, /"squash"/],
    ["an unknown category", { categorization: { category: "lesson" } }, /category "lesson"/],
    ["no level", { categorization: { level: [] } }, /level is empty/],
    ["an unknown level", { categorization: { level: ["pro"] } }, /level "pro"/],
    ["an unknown gender", { categorization: { gender: "adults" } }, /gender/],
    ["no country", { location: { country: "" } }, /country is missing/],
    ["latitude out of range", { location: { lat: 95, lng: 0 } }, /lat\/lng/],
    ["longitude out of range", { location: { lat: 0, lng: -181 } }, /lat\/lng/],
    ["a price without a currency", { pricing: { price_min: 100, price_max: 200, currency: null } }, /without a currency/],
    ["a currency that isn't a code", { pricing: { currency: "euro" } }, /ISO code/],
    ["price_max below price_min", { pricing: { price_min: 500, price_max: 400 } }, /below price_min/],
    ["a negative price", { pricing: { price_min: -5, price_max: 10 } }, /negative/],
    ["an unknown price_unit", { pricing: { price_unit: "per_couple" } }, /price_unit/],
    ["an unknown court surface", { sport_specific: { court_surface: ["Sand"] } }, /court_surface "Sand"/],
    ["an unknown accommodation_type", { sport_specific: { accommodation_type: "tent" } }, /accommodation_type/],
  ])("%s", (_, over, message) => {
    expect(errorsFor(over).join("\n")).toMatch(message);
  });

  it("suggests the list's name for a common alias", () => {
    expect(errorsFor({ location: { country: "Turkey" } })[0]).toMatch(/did you mean Türkiye/);
    expect(errorsFor({ location: { country: "UK" } })[0]).toMatch(/did you mean United Kingdom/);
    expect(errorsFor({ location: { country: "Mallorca" } })[0]).toMatch(/did you mean Spain/);
  });

  it("refuses dates that aren't YYYY-MM-DD", () => {
    expect(errorsFor({ sessions: [{ start_date: "01/06/2099" }] })).toContain("sessions[0] dates aren't YYYY-MM-DD");
  });

  it("refuses a date that ends before it starts", () => {
    expect(errorsFor({ sessions: [{ start_date: FUTURE, end_date: "2099-05-30" }] })).toContain("sessions[0] ends before it starts");
  });

  it("refuses a session booking link that isn't a web address", () => {
    expect(errorsFor({ sessions: [{ start_date: FUTURE, booking_url: "call us" }] })).toContain("sessions[0].booking_url is not a web address");
  });

  it("refuses a program with no upcoming dates and no schedule notes", () => {
    expect(errorsFor({ sessions: [] })).toContain("no upcoming sessions and no schedule_notes: say when it runs");
    expect(errorsFor({ sessions: [{ start_date: PAST, end_date: PAST }] })).toContain("no upcoming sessions and no schedule_notes: say when it runs");
  });

  it("refuses a file that isn't an object at all without throwing", () => {
    expect(validate(null).errors.length).toBeGreaterThan(0);
  });
});

describe("validate: imported with warnings", () => {
  it("accepts a seasonal program with schedule notes instead of dates", () => {
    const { errors, record } = validate(listing({ sessions: [], schedule_notes: "Held each November; 2027 dates to be announced" }));
    expect(errors).toEqual([]);
    expect(record.sessions).toEqual([]);
  });

  it("drops past dates with a warning", () => {
    const { errors, warnings, record } = validate(listing({ sessions: [{ start_date: PAST, end_date: PAST }, { start_date: FUTURE, end_date: FUTURE_END }] }));
    expect(errors).toEqual([]);
    expect(warnings).toContain(`sessions[0] (${PAST}) has passed; dropped`);
    expect(record.sessions.map((s) => s.start_date)).toEqual([FUTURE]);
  });

  it("keeps the first of two sessions on the same start date", () => {
    const { warnings, record } = validate(
      listing({ sessions: [{ start_date: FUTURE, end_date: FUTURE_END, status: "waitlist" }, { start_date: FUTURE, end_date: FUTURE_END, status: "available" }] }),
    );
    expect(warnings).toContain(`two sessions start on ${FUTURE}; kept the first`);
    expect(record.sessions).toHaveLength(1);
    expect(record.sessions[0].status).toBe("waitlist");
  });

  it("sorts sessions by start date and defaults the end date and status", () => {
    const { record } = validate(listing({ sessions: [{ start_date: "2099-09-01", status: "nonsense" }, { start_date: FUTURE, end_date: FUTURE_END }] }));
    expect(record.sessions.map((s) => s.start_date)).toEqual([FUTURE, "2099-09-01"]);
    expect(record.sessions[1]).toMatchObject({ end_date: "2099-09-01", status: "available" });
  });

  it.each([
    ["no listing_url", { meta: { listing_url: null } }, /disappearance can't be detected/],
    ["a file name that doesn't match the slug", null, /file name doesn't match/],
    ["no photos", { media: { images: [] } }, /no photos/],
    ["a very short description", { core_identity: { description: "Tennis." } }, /description missing or very short/],
    ["an unknown coach ratio", { sport_specific: { player_to_coach_ratio: "7:1" } }, /player_to_coach_ratio "7:1"/],
  ])("%s", (_, over, message) => {
    const { errors, warnings } = over ? validate(listing(over)) : validate(listing(), "other-name.json");
    expect(errors).toEqual([]);
    expect(warnings.join("\n")).toMatch(message);
  });

  it("drops a coach ratio that isn't on the list", () => {
    expect(validate(listing({ sport_specific: { player_to_coach_ratio: "7:1" } })).record.player_to_coach_ratio).toBeNull();
  });
});

describe("validate: cleaning", () => {
  it("falls back to source_url when there's no booking_url", () => {
    expect(validate(listing({ core_identity: { booking_url: null } })).record.booking_url).toBe("https://example.com/camps");
  });

  it("fills a missing min or max price from the other", () => {
    expect(validate(listing({ pricing: { price_min: 900, price_max: null } })).record).toMatchObject({ price_min: 900, price_max: 900 });
    expect(validate(listing({ pricing: { price_min: null, price_max: 900 } })).record).toMatchObject({ price_min: 900, price_max: 900 });
  });

  it("reads numbers written as text", () => {
    expect(validate(listing({ pricing: { price_min: "1200", price_max: "1500" } })).record.price_min).toBe(1200);
  });

  it("lower-cases sports and levels", () => {
    const { errors, record } = validate(listing({ categorization: { racket_sport: ["Padel"], level: ["All Levels"] } }));
    expect(errors).toEqual([]);
    expect(record.sports).toEqual(["padel"]);
    expect(record.level).toEqual(["all levels"]);
  });

  it("drops unknown themes rather than refusing them", () => {
    expect(validate(listing({ categorization: { theme: ["group", "luxury"] } })).record.theme).toEqual(["group"]);
  });

  it("keeps at most six photos and only web addresses", () => {
    const images = ["not a url", ...Array.from({ length: 8 }, (_, i) => `https://example.com/${i}.jpg`)];
    const { record } = validate(listing({ media: { images } }));
    expect(record.images).toHaveLength(6);
    expect(record.images[0]).toBe("https://example.com/0.jpg");
  });

  it("clamps the data quality score to 0..1", () => {
    expect(validate(listing({ meta: { data_quality_score: 3 } })).record.data_quality_score).toBe(1);
    expect(validate(listing({ meta: { data_quality_score: -1 } })).record.data_quality_score).toBe(0);
  });

  it("records the marketplace a program is sold through", () => {
    expect(validate(listing()).record.sold_through).toBeNull();
    expect(validate(listing({ core_identity: { sold_through: "BookRetreats" } })).record.sold_through).toBe("BookRetreats");
  });
});

describe("validateVenue", () => {
  const venue = (over = {}) => {
    const base = {
      meta: { slug: "example-resort", source_url: "https://example.com" },
      core_identity: { name: "Example Resort", kind: "resort", website: "https://example.com", stars: 4.6 },
      location: { country: "Portugal", lat: 37.1, lng: -8.1 },
      facilities: { racket_sport: ["tennis", "padel"], courts: [{ sport: "tennis", count: 8, surface: "Clay" }] },
      media: { images: ["https://example.com/a.jpg"] },
    };
    for (const [k, v] of Object.entries(over)) base[k] = { ...base[k], ...v };
    return base;
  };

  it("passes a good venue", () => {
    const { errors, warnings, record } = validateVenue(venue(), "example-resort.json");
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
    expect(record.stars).toBe(5);
    expect(record.courts).toEqual([{ sport: "tennis", count: 8, surface: "Clay", indoor: false }]);
  });

  it.each([
    ["a bad slug", { meta: { slug: "Example Resort" } }, /meta.slug/],
    ["no name", { core_identity: { name: "" } }, /name is missing/],
    ["an unknown kind", { core_identity: { kind: "villa" } }, /kind "villa"/],
    ["no website or source", { core_identity: { website: null }, meta: { source_url: null } }, /website/],
    ["a country not on the list", { location: { country: "Bali" } }, /country "Bali"/],
    ["no sport", { facilities: { racket_sport: [] } }, /racket_sport is empty/],
  ])("refuses %s", (_, over, message) => {
    expect(validateVenue(venue(over)).errors.join("\n")).toMatch(message);
  });

  it("drops courts for other sports, unknown surfaces, out-of-range stars and coordinates", () => {
    const { record } = validateVenue(
      venue({
        core_identity: { stars: 7 },
        location: { lat: 120, lng: 10 },
        facilities: { courts: [{ sport: "squash", count: 2 }, { sport: "padel", count: 4, surface: "Glass", indoor: true }] },
      }),
    );
    expect(record.stars).toBeNull();
    expect(record.lat).toBeNull();
    expect(record.lng).toBe(10);
    expect(record.courts).toEqual([{ sport: "padel", count: 4, surface: null, indoor: true }]);
  });
});
