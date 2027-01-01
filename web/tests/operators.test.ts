// Operator profiles: what the data file may say, and how a name or phone number is shortened.
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import logos from "../data/operator-logos.json";
import profiles from "../data/operators.json";
import { initials, operatorLogo, operatorProfile, telHref } from "@/lib/operators";

type Entry = Record<string, unknown> & { website: string; reviews?: { site: string; url: string }[] };
const entries = Object.entries(profiles as unknown as Record<string, Entry>);

describe("data/operators.json", () => {
  it.each(entries)("%s names the page each fact came from", (_slug, p) => {
    for (const [fact, source] of [["bio", "bioSource"], ["base", "baseSource"], ["email", "contactSource"], ["phone", "contactSource"], ["reviews", "reviewsSource"]])
      if (p[fact]) expect([p[source]].flat().every((url) => /^https:\/\//.test(String(url))), `${fact} needs ${source}`).toBe(true);
    expect(p.website).toMatch(/^https:\/\//);
    for (const r of p.reviews ?? []) expect(r.url).toMatch(/^https:\/\//);
  });

  it("has a file for every logo, square icon and white copy it records", () => {
    type Files = { file?: string; mark?: { file: string }; white?: { file: string } };
    for (const [slug, logo] of Object.entries(logos as Record<string, Files>))
      for (const file of [logo.file, logo.mark?.file, logo.white?.file]) if (file) expect(existsSync(`public${file}`), `${slug} ${file}`).toBe(true);
  });
});

describe("operatorProfile", () => {
  it("prefers what admin saved, and leaves out what nobody sourced", () => {
    expect(operatorProfile({ slug: "active-away", website: "https://example.com/", description: "Ours." })).toMatchObject({ website: "https://example.com/", bio: "Ours." });
    expect(operatorProfile({ slug: "nobody-we-know", website: null, description: null })).toEqual({ website: null, bio: null, base: null, email: null, phone: null, reviews: [] });
    expect(operatorLogo("nobody-we-know")).toBeNull();
  });
});

it("shortens a name to two telling letters", () => {
  expect(["Active Away", "Wanderlands", "Pickleball in Paradise", "M3 Padel Academy", "Emilio Sánchez Academy"].map(initials)).toEqual(["AA", "W", "PP", "MP", "ES"]);
});

it("drops a bracketed 0 from a phone link", () => {
  expect(telHref("+33 (0)4 83 88 14 30")).toBe("tel:+33483881430");
});
