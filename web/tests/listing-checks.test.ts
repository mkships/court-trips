// The checks a listing must pass before it can be published from /admin (src/lib/admin/checks.ts).
import { describe, expect, it } from "vitest";
import { hasErrors, programChecks, venueChecks, type VenueForChecks } from "@/lib/admin/checks";

type Program = Parameters<typeof programChecks>[0];

const FUTURE = "2099-06-01";
const PAST = "2000-01-01";

// a program that raises no checks at all
const program = (over: Partial<Program> = {}): Program => ({
  title: "Algarve Tennis Week",
  organizer: "Example Tennis",
  description: "Five mornings of coaching on clay courts, with afternoons free and match play on the last day.",
  sports: ["tennis"],
  category: "camp",
  level: ["intermediate"],
  country: "Portugal",
  bookingUrl: "https://example.com/book",
  scheduleNotes: null,
  priceMin: 1000,
  priceMax: 1200,
  currency: "EUR",
  sessions: [{ startDate: FUTURE, endDate: "2099-06-07", bookingUrl: null, priceOverride: null }],
  photoCount: 3,
  ...over,
});
const messages = (over: Partial<Program>, level?: "error" | "warning") =>
  programChecks(program(over))
    .filter((c) => !level || c.level === level)
    .map((c) => c.message);

describe("programChecks", () => {
  it("raises nothing for a complete listing", () => {
    expect(programChecks(program())).toEqual([]);
    expect(hasErrors(programChecks(program()))).toBe(false);
  });

  describe("errors block publishing", () => {
    it.each<[string, Partial<Program>, string, string]>([
      ["no title", { title: "  " }, "No program name", "title"],
      ["no operator", { organizer: "" }, "No operator", "organizer"],
      ["no sport", { sports: [] }, "No sport", "racket_sport"],
      ["no level", { level: [] }, "No playing level", "level"],
      ["no country", { country: "" }, "No country", "country"],
      ["no booking link", { bookingUrl: "" }, "No booking link", "booking_url"],
      ["a price without a currency", { currency: null }, "A price without a currency", "currency"],
      ["the highest price below the lowest", { priceMin: 1200, priceMax: 1000 }, "The highest price is below the lowest", "price_max"],
      ["no dates and no schedule notes", { sessions: [] }, "No dates and no schedule notes", "sessions"],
    ])("%s", (_, over, message, field) => {
      const checks = programChecks(program(over));
      expect(checks).toContainEqual({ level: "error", message, field });
      expect(hasErrors(checks)).toBe(true);
    });

    it("allows no price at all", () => {
      expect(messages({ priceMin: null, priceMax: null, currency: null }, "error")).toEqual([]);
    });
  });

  describe("warnings are worth a look but don't block", () => {
    it("a booking link that isn't https", () => {
      const checks = programChecks(program({ bookingUrl: "http://example.com/book" }));
      expect(checks).toEqual([{ level: "warning", message: "The booking link isn't https", field: "booking_url" }]);
      expect(hasErrors(checks)).toBe(false);
    });

    it("a currency with no exchange rate", () => {
      expect(messages({ currency: "MVR" }, "warning")).toEqual(["No exchange rate for MVR: visitors see this price in MVR only"]);
    });

    it("only past dates and no schedule notes", () => {
      expect(messages({ sessions: [{ startDate: PAST, endDate: PAST, bookingUrl: null, priceOverride: null }] })).toEqual([
        "No upcoming dates: it will show as “dates on request”",
        "1 date has passed and won't show",
      ]);
    });

    it("schedule notes stand in for dates", () => {
      expect(messages({ sessions: [], scheduleNotes: "Held each November" })).toEqual([]);
      expect(messages({ sessions: [{ startDate: PAST, endDate: PAST, bookingUrl: null, priceOverride: null }], scheduleNotes: "Held each November" })).toEqual([
        "1 date has passed and won't show",
      ]);
    });

    it("counts past dates", () => {
      const past = { startDate: PAST, endDate: PAST, bookingUrl: null, priceOverride: null };
      expect(messages({ sessions: [past, past, ...program().sessions] })).toEqual(["2 dates have passed and won't show"]);
    });

    it("a From price hidden because every date has its own", () => {
      const sessions = [
        { startDate: FUTURE, endDate: FUTURE, bookingUrl: null, priceOverride: 1100 },
        { startDate: "2099-07-01", endDate: "2099-07-01", bookingUrl: null, priceOverride: 1300 },
      ];
      expect(messages({ sessions })).toEqual([
        "Every upcoming date has its own price (from 1100), so the From price of 1000 isn't shown. Clear the dates' prices to use it",
      ]);
      // no warning when the From price agrees, or when some date uses it
      expect(messages({ sessions, priceMin: 1100 })).toEqual([]);
      expect(messages({ sessions: [...sessions, { startDate: "2099-08-01", endDate: "2099-08-01", bookingUrl: null, priceOverride: null }] })).toEqual([]);
    });

    it.each([
      ["2099-06-02", "https://example.com/book?date=2099-06-02"],
      ["20990602", "https://example.com/book/20990602"],
      ["02-06-2099", "https://example.com/book?from=02-06-2099"],
      ["02/06/2099 (encoded)", "https://example.com/book?from=02%2F06%2F2099"],
    ])("a booking link whose date (%s) doesn't match the session", (_, bookingUrl) => {
      const sessions = [{ startDate: FUTURE, endDate: "2099-06-07", bookingUrl, priceOverride: null }];
      expect(messages({ sessions })).toEqual([`The ${FUTURE} session's booking link mentions 2099-06-02`]);
    });

    it("no warning when the booking link's date is the start or end date, or there's none", () => {
      const s = (bookingUrl: string) => [{ startDate: FUTURE, endDate: "2099-06-07", bookingUrl, priceOverride: null }];
      expect(messages({ sessions: s("https://example.com/book?d=2099-06-01") })).toEqual([]);
      expect(messages({ sessions: s("https://example.com/book?d=2099-06-07") })).toEqual([]);
      expect(messages({ sessions: s("https://example.com/book/camp-42") })).toEqual([]);
    });

    it("a missing or short description", () => {
      expect(messages({ description: null })).toEqual(["The description is missing or very short"]);
      expect(messages({ description: "Tennis by the sea." })).toEqual(["The description is missing or very short"]);
    });

    it("no photos", () => {
      expect(messages({ photoCount: 0 })).toEqual(["No photos: the card shows the court drawing instead"]);
    });
  });
});

describe("venueChecks", () => {
  const venue = (over: Partial<VenueForChecks> = {}): VenueForChecks => ({
    name: "Example Resort",
    kind: "resort",
    country: "Portugal",
    sports: ["tennis"],
    website: "https://example.com",
    lat: 37.1,
    lng: -8.1,
    ...over,
  });

  it("raises nothing for a complete venue", () => {
    expect(venueChecks(venue())).toEqual([]);
  });

  it.each<[string, Partial<VenueForChecks>, string]>([
    ["no name", { name: " " }, "No name"],
    ["no country", { country: "" }, "No country"],
    ["no sport", { sports: [] }, "No sport"],
  ])("blocks publishing with %s", (_, over, message) => {
    const checks = venueChecks(venue(over));
    expect(checks.map((c) => c.message)).toEqual([message]);
    expect(hasErrors(checks)).toBe(true);
  });

  it("warns about no website or no map position", () => {
    const checks = venueChecks(venue({ website: null, lat: null }));
    expect(checks.map((c) => c.message)).toEqual(["No website: the card links nowhere", "No map position yet"]);
    expect(hasErrors(checks)).toBe(false);
  });
});
