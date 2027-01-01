// Structured data (src/lib/jsonld.ts): each type has the properties Google's Rich Results Test requires,
// and nothing the listing doesn't say.
import { describe, expect, it } from "vitest";
import { operatorData, tripData, venueData } from "@/lib/jsonld";
import type { Operator, ProgramDetail, Venue } from "@/lib/sports";

// what a page receives: undefined properties are gone once it's JSON
const json = (data: unknown) => JSON.parse(JSON.stringify(data));

const session = (over: Partial<ProgramDetail["sessions"][number]> = {}) =>
  ({ start: "2099-05-01", end: "2099-05-04", status: "available", price: 500, bookingUrl: null, ...over }) as ProgramDetail["sessions"][number];

const program = (over: Partial<ProgramDetail> = {}) =>
  ({
    slug: "algarve-week",
    title: "Algarve Tennis Week",
    organizer: "Example Tennis",
    operatorSlug: "example-tennis",
    operatorWebsite: "https://example.com/",
    description: "Coaching each morning.",
    place: "Vilamoura, Algarve",
    country: "Portugal",
    venueName: null,
    sessions: [session()],
    priceMin: 500,
    priceMax: 700,
    currency: "EUR",
    photos: [],
    ...over,
  }) as ProgramDetail;

describe("tripData", () => {
  it("gives a dated trip one event per date with its place, operator and offer", () => {
    const events = json(tripData(program({ sessions: [session(), session({ start: "2099-06-01", end: "2099-06-04", status: "sold_out" })] })));
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({
      "@type": "Event",
      name: "Algarve Tennis Week",
      startDate: "2099-05-01",
      endDate: "2099-05-04",
      location: { "@type": "Place", address: { addressLocality: "Vilamoura, Algarve", addressCountry: "PT" } },
      organizer: { name: "Example Tennis", url: "https://example.com/" },
      offers: { price: 500, priceCurrency: "EUR", availability: "https://schema.org/InStock", url: expect.stringContaining("/programs/algarve-week") },
    });
    expect(events[1].offers.availability).toBe("https://schema.org/SoldOut");
  });

  it("has no offer when the price is on request", () => {
    const [event] = json(tripData(program({ sessions: [session({ price: null })] })));
    expect(event).toMatchObject({ "@type": "Event", startDate: "2099-05-01" });
    expect(event).not.toHaveProperty("offers");
  });

  it("describes a trip without dates as a TouristTrip, with no dates or availability", () => {
    const [trip] = json(tripData(program({ sessions: [] })));
    expect(trip).toMatchObject({
      "@type": "TouristTrip",
      itinerary: { "@type": "Place" },
      provider: { name: "Example Tennis" },
      offers: { "@type": "AggregateOffer", lowPrice: 500, highPrice: 700, priceCurrency: "EUR" },
    });
    expect(JSON.stringify(trip)).not.toMatch(/startDate|availability/);
    expect(json(tripData(program({ sessions: [], priceMin: null })))[0]).not.toHaveProperty("offers");
  });
});

describe("venueData", () => {
  const venue = (over: Partial<Venue> = {}) =>
    ({
      slug: "example-resort", name: "Example Resort", kind: "resort", place: "Vilamoura", country: "Portugal", website: "https://resort.example/",
      description: null, stars: 5, photos: [], amenities: ["spa"],
      courts: [{ sport: "tennis", count: 6, surface: "Clay", indoor: false }, { sport: "padel", count: null, surface: null, indoor: true }],
      ...over,
    }) as Venue;

  it("has the name and address a LocalBusiness needs, and its courts", () => {
    expect(json(venueData(venue()))).toMatchObject({
      "@type": ["Resort", "SportsActivityLocation"],
      name: "Example Resort",
      url: expect.stringContaining("/resorts/example-resort"),
      sameAs: "https://resort.example/",
      address: { addressLocality: "Vilamoura", addressCountry: "PT" },
      starRating: { ratingValue: 5 },
      amenityFeature: [{ name: "Clay tennis courts", value: 6 }, { name: "Indoor padel courts", value: true }, { name: "spa", value: true }],
    });
  });

  it("calls a club a sports location, without hotel stars", () => {
    const club = json(venueData(venue({ kind: "club" })));
    expect(club["@type"]).toBe("SportsActivityLocation");
    expect(club).not.toHaveProperty("starRating");
  });
});

it("names an operator with its website and sports", () => {
  const operator = { slug: "example-tennis", name: "Example Tennis", website: "https://example.com/", description: null } as Operator;
  expect(json(operatorData(operator, ["tennis", "padel"]))).toMatchObject({ "@type": "Organization", url: expect.stringContaining("/operators/example-tennis"), sameAs: "https://example.com/", knowsAbout: ["Tennis", "Padel"] });
});
