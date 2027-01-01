import type { Metadata } from "next";
import Link from "next/link";
import { CONTAINER } from "@/components/Browse";
import { CountryFlag } from "@/components/CountryFlag";
import { JsonLd } from "@/components/JsonLd";
import { Crumbs } from "@/components/Landing";
import { INTRO, PageHeader } from "@/components/PageHeader";
import { Stats } from "@/components/Stats";
import { CompareIcon, FlagIcon, SuitcaseIcon } from "@/components/icons";
import { continentOf, countryLabel, type Continent } from "@/lib/country-info";
import { countLine, tripCounts } from "@/lib/counts";
import { getHomeData, getUnderway } from "@/lib/db";
import { searchHref } from "@/lib/filters";
import { breadcrumbs } from "@/lib/jsonld";
import { landingAt, landingHref, sportsIn } from "@/lib/landing";
import { SPORT_NAMES, type Listing } from "@/lib/sports";
import { coverPhoto, programCount } from "@/lib/tiles";
import { SECTION, H2 } from "@/lib/ui";

export async function generateMetadata(): Promise<Metadata> {
  const title = "Tennis, pickleball and padel trips by country | Court Trips";
  const description = "Every country with a coached tennis, pickleball or padel trip on Court Trips, by continent, with how many trips each has.";
  const { listings } = await getHomeData();
  return {
    title,
    description,
    alternates: { canonical: "/destinations" },
    openGraph: { title, description, images: [coverPhoto(listings) ?? "/opengraph-image"] },
  };
}

export const revalidate = 3600;

const CRUMBS = [
  { name: "Home", href: "/" },
  { name: "Destinations", href: "/destinations" },
];
// most trips first
const CONTINENT_ORDER: Continent[] = ["Europe", "North America", "Asia", "South America", "Africa", "Oceania", "Antarctica"];

// Every country with a trip, by continent. A country with enough trips has its own page
// (src/lib/landing.ts); the others open their main sport's page there, or the search for it.
export default async function DestinationsPage() {
  const [{ listings }, underway] = await Promise.all([getHomeData(), getUnderway()]);
  const byCountry = new Map<string, Listing[]>();
  for (const t of listings) if (t.country) byCountry.set(t.country, [...(byCountry.get(t.country) ?? []), t]);
  const countries = [...byCountry]
    .map(([country, tiles]) => {
      const sports = sportsIn(tiles)
        .map((sport) => ({ sport, trips: programCount(tiles.filter((t) => t.sports.includes(sport))) }))
        .sort((a, b) => b.trips - a.trips);
      // its hub, else its main sport's page there, else the search
      const page =
        landingAt(landingHref({ kind: "destination", country }), listings) ??
        landingAt(landingHref({ kind: "place", sport: sports[0].sport, country }), listings);
      return {
        country,
        sports,
        trips: programCount(tiles),
        href: page ? landingHref(page) : searchHref(sports[0].sport, "programs", { where: country }),
        continent: continentOf(country),
      };
    })
    .sort((a, b) => b.trips - a.trips || a.country.localeCompare(b.country));
  const continents = CONTINENT_ORDER.map((continent) => ({ continent, countries: countries.filter((c) => c.continent === continent) })).filter(
    (c) => c.countries.length > 0,
  );
  const counts = tripCounts(listings, underway);

  return (
    <main className={CONTAINER}>
      <JsonLd data={breadcrumbs(CRUMBS)} />
      <Crumbs crumbs={CRUMBS} />
      <PageHeader
        title="Destinations"
        introClass={`mt-5 text-ink-soft ${INTRO}`}
        intro="Coached tennis, pickleball and padel trips by country. Pick a country to see what runs there."
        aside={
          <>
            <p className="mt-3 font-semibold tabular-nums lg:hidden">{countLine(counts)}</p>
            <Stats
              className="max-lg:hidden lg:flex! lg:justify-between lg:gap-x-4! lg:max-xl:[&_svg]:hidden"
              items={[
                { icon: SuitcaseIcon, value: counts.trips, label: "trips" },
                { icon: CompareIcon, value: counts.dates, label: "upcoming dates" },
                { icon: FlagIcon, value: counts.countries, label: counts.countries === 1 ? "country" : "countries" },
              ]}
            />
          </>
        }
      />
      {continents.map(({ continent, countries: list }) => (
        <section key={continent} aria-labelledby={`in-${continent}`} className={SECTION}>
          <h2 id={`in-${continent}`} className={H2}>
            {continent}
          </h2>
          <ul className="mt-4 grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => (
                <li key={c.country}>
                  <Link href={c.href} className="group -mx-3 flex items-center gap-4 rounded-2xl px-3 py-2.5 transition-colors hover:bg-mist">
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-mist transition-colors group-hover:bg-white" aria-hidden="true">
                      <CountryFlag country={c.country} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold">{countryLabel(c.country)}</span>
                      <span className="block truncate text-[0.875rem] text-ink-soft">
                        {c.sports.map((s) => `${s.trips} ${SPORT_NAMES[s.sport].toLowerCase()}`).join(" · ")}
                      </span>
                    </span>
                  </Link>
                </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
