import type { MetadataRoute } from "next";
import { getHomeData, getLastUpdated, getOperators, programSlugs } from "@/lib/db";
import { landingHref, landingPages, tilesFor } from "@/lib/landing";
import { siteUrl } from "@/lib/site";

export const revalidate = 3600;

// Pages whose words are in the code rather than the database: the day their text last changed.
// Update the date when you edit one.
const WRITTEN_PAGES: Record<string, string> = {
  "/about": "2027-01-01",
  "/for-operators": "2026-11-27",
  "/list-your-program": "2026-11-17",
  "/newsletter": "2026-11-27",
};

// Every public page at its canonical address: the landing pages (each sport, its formats and
// countries, and the country hubs: src/lib/landing.ts), then each trip, resort and operator. /trips is
// the search, and names a landing page as its canonical, so it isn't listed; nor are the resort lists
// with a ?sport=. The same sources as the pages' own generateStaticParams.
// A page's lastmod is when its record was last saved; a page that lists others takes the newest of theirs.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [slugs, { venues, listings }, operators, updated] = await Promise.all([programSlugs(), getHomeData(), getOperators(), getLastUpdated()]);
  const newest = (times: (string | undefined)[]) => times.filter((t): t is string => !!t).sort().at(-1);
  const trips = newest(Object.values(updated.programs));
  const resorts = newest(venues.map((v) => updated.venues[v.slug]));
  const pages: [path: string, lastModified: string | undefined][] = [
    ["/", newest([trips, resorts])],
    ...landingPages(listings).map((page): [string, string | undefined] => [
      landingHref(page),
      newest(tilesFor(page, listings).map((t) => updated.programs[t.programSlug])),
    ]),
    ["/destinations", trips],
    ["/resorts", resorts],
    ["/operators", newest(operators.map((o) => updated.operators[o.slug]))],
    ...Object.entries(WRITTEN_PAGES),
    ...slugs.map((slug): [string, string | undefined] => [`/programs/${slug}`, updated.programs[slug]]),
    ...venues.map((venue): [string, string | undefined] => [`/resorts/${venue.slug}`, updated.venues[venue.slug]]),
    ...operators.map((operator): [string, string | undefined] => [`/operators/${operator.slug}`, updated.operators[operator.slug]]),
  ];
  const base = siteUrl();
  return pages.map(([path, lastModified]) => ({ url: new URL(path, base).toString(), lastModified }));
}
