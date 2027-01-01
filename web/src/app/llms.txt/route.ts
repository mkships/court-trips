import { inCountry } from "@/lib/country-info";
import { getHomeData, getOperators } from "@/lib/db";
import { busiest, landingHeading, landingHref, landingPages, tilesFor, type Landing } from "@/lib/landing";
import { siteUrl } from "@/lib/site";
import { SPORT_NAMES } from "@/lib/sports";
import { programCount } from "@/lib/tiles";

export const revalidate = 3600;

// /llms.txt (llmstxt.org): a short guide to the site for AI assistants, in Markdown. Built from the
// live listings like the landing pages it links to, so it never names a page that isn't there.
const KEY_DESTINATIONS = 12;
const KEY_PLACES = 12;

export async function GET() {
  const [{ listings, venues }, operators] = await Promise.all([getHomeData(), getOperators()]);
  const pages = landingPages(listings);
  const base = siteUrl();
  const link = (name: string, path: string, note?: string) => `- [${name}](${new URL(path, base)})${note ? `: ${note}` : ""}`;
  const trips = (page: Landing) => {
    const n = programCount(tilesFor(page, listings));
    return `${n} ${n === 1 ? "trip" : "trips"}`;
  };
  const landing = (page: Landing) => link(landingHeading(page, tilesFor(page, listings)), landingHref(page), trips(page));

  const text = `# Court Trips

> An independent directory of coached tennis, pickleball and padel holidays for adults: camps, clinics and getaways worldwide. Players book directly with the operator who runs the trip. Court Trips charges no fee and takes no commission.

Prices, dates and availability come from each operator and can change. Check the operator's own page, linked from every trip, before booking. Court Trips does not take bookings or payments.

${link("About Court Trips", "/about", "what it is, how trips are chosen and checked")}

## Sports

${pages.filter((p) => p.kind === "sport" || p.kind === "format").map(landing).join("\n")}

## Destinations

${busiest("destination", listings, pages).slice(0, KEY_DESTINATIONS).map(({ page }) => landing(page)).join("\n")}
${link("All destinations", "/destinations", "every country with a trip")}

## Sports by country

${busiest("place", listings, pages)
  .slice(0, KEY_PLACES)
  .map(({ page }) => link(`${SPORT_NAMES[page.sport]} ${inCountry(page.country)}`, landingHref(page), trips(page)))
  .join("\n")}

## Operators and venues

${link("Operators", "/operators", `the ${operators.length} academies, coaches and tour operators who run the trips`)}
${link("Resorts and clubs", "/resorts", `${venues.length} venues with courts on site, and the trips that run there`)}
${link("For operators", "/for-operators", "how listing works")}

## Every page

${link("Sitemap", "/sitemap.xml", "every trip, venue, operator and destination page, with when each was last updated")}
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
