// Titles and descriptions for search results (src/lib/seo.ts).
import { describe, expect, it } from "vitest";
import { placedTitle, tripAlt, tripDescription, venueAlt, withBrand } from "@/lib/seo";
import type { ProgramDetail } from "@/lib/sports";

const raleigh = { place: "Raleigh, North Carolina", country: "United States" };

describe("placedTitle", () => {
  it("shortens a name that is too long by itself", () => {
    expect(placedTitle("Engage two-day intermediate pickleball camp in Medfield, Massachusetts", { place: "Medfield, Massachusetts", country: "United States" })).toBe(
      "Engage two-day intermediate pickleball camp in Medfield",
    );
    const laToc = placedTitle("Pickleball clinic week at Sandals La Toc with Mary Helen Atkins and Jodie Merrill", { place: "Castries", country: "Saint Lucia" });
    expect(laToc).toMatch(/^Pickleball clinic week at Sandals La Toc, /);
    expect(laToc.length).toBeLessThanOrEqual(60);
  });

  it("adds the place to a name that doesn't say it", () => {
    expect(placedTitle("Sani Resort", { place: "Kassandra, Halkidiki", country: "Greece" })).toBe("Sani Resort, Kassandra, Halkidiki, Greece | Court Trips");
  });
  it("says a place once when the name already has it", () => {
    expect(placedTitle("Better Pickleball camp in Raleigh, North Carolina", raleigh)).toBe("Better Pickleball camp in Raleigh, North Carolina");
    expect(placedTitle("Pickleball camp in Raleigh", raleigh)).toBe("Pickleball camp in Raleigh, North Carolina, US | Court Trips");
  });
  it("prefers the town to the brand when there isn't room for both", () => {
    expect(placedTitle("Padel week at Emilio Sánchez Academy", { place: "Barcelona", country: "Spain" })).toBe("Padel week at Emilio Sánchez Academy, Barcelona");
  });
  it("doesn't find a place inside another word", () => {
    expect(placedTitle("Bathing and tennis", { place: "Bath", country: "United Kingdom" })).toContain("Bath, United Kingdom");
  });
});

it("drops the brand from a title it would push past 60 characters", () => {
  expect(withBrand("Padel camps")).toBe("Padel camps | Court Trips");
  expect(withBrand("Pickleball vacations and camps in the United States")).toBe("Pickleball vacations and camps in the United States");
});

describe("tripDescription", () => {
  const program = (over: Partial<ProgramDetail>) =>
    ({
      sports: ["pickleball"], category: "camp", ...raleigh, organizer: "Better Pickleball", currency: "USD", priceUnit: "per_person", priceMin: 695,
      sessions: [{ start: "2099-04-10", end: "2099-04-12", status: "available", price: 695, bookingUrl: null }], description: "", ...over,
    }) as ProgramDetail;
  it("states the sport, place, dates and lowest price", () => {
    expect(tripDescription(program({}))).toBe(
      "Pickleball camp in Raleigh, North Carolina, United States, 10–12 Apr 2099, from $695 per person. Run by Better Pickleball.",
    );
  });
  it("leaves out what isn't known and stays within the limit", () => {
    const text = tripDescription(program({ sessions: [], priceMin: null, description: "Three days of drills with video review. ".repeat(9) }));
    expect(text).not.toMatch(/from|\d{4}/);
    expect(text.length).toBeLessThanOrEqual(155);
  });
});

it("says which trip or venue a photo belongs to", () => {
  expect(tripAlt({ sports: ["padel"], category: "camp", place: "Madrid", country: "Spain", venueName: "M3 Padel Academy" })).toBe("Padel camp at M3 Padel Academy, Madrid, Spain");
  expect(
    venueAlt({ name: "Sani Resort", place: "Kassandra", country: "Greece", courts: [{ sport: "tennis", count: 8, surface: "Clay", indoor: false }] }),
  ).toBe("Sani Resort in Kassandra, Greece, with clay tennis courts");
});
