import type { Metadata } from "next";
import { CONTAINER, CountryChips, Empty, FORMAT_NOUNS, FilterChips, H1_RESULTS, SportPills, inCountry, monthLabel, resolveWhere } from "@/components/Browse";
import { TILE_GRID, TripCard } from "@/components/Cards";
import { PageHeader } from "@/components/PageHeader";
import { RefineBar } from "@/components/RefineBar";
import { SearchBar } from "@/components/SearchBar";
import { countLine, tripCounts } from "@/lib/counts";
import { getRates } from "@/lib/currency";
import { getHomeData, getUnderway } from "@/lib/db";
import { cheapestFirst, matchesTile, parseMax, parseSearch, withinMax, type SearchKey, type SearchValues } from "@/lib/filters";
import { landingForSearch } from "@/lib/landing";
import { withBrand } from "@/lib/seo";
import { SPORT_NAMES, type Listing, type Sport } from "@/lib/sports";
import { groupTrips, programCount } from "@/lib/tiles";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  // This is the search. Search engines are pointed at the landing page that shows the same trips
  // (padel in Spain, pickleball camps) when there is one, else at the sport's own page.
  const { sport, values } = parseSearch(await searchParams);
  const { listings } = await getHomeData();
  resolveWhere(values, listings.filter((l) => l.sports.includes(sport)).map((l) => l.country));
  const name = SPORT_NAMES[sport];
  return {
    title: withBrand(`Search ${name.toLowerCase()} trips by country, month and level`),
    description: `${name} camps, clinics and getaways for adults. Filter by country, month, level and format, then book with the operator.`,
    alternates: { canonical: landingForSearch(sport, values, listings) },
  };
}

const LEVEL_PHRASES: Record<string, string> = {
  beginner: "for beginners",
  intermediate: "for intermediate players",
  advanced: "for advanced players",
};

// "2 tennis getaways in Greece in May 2027 for advanced players"
function heading(n: number, sport: Sport, v: SearchValues) {
  const [one, many] = (v.format && FORMAT_NOUNS[v.format]) || ["trip", "trips"];
  return [
    `${n || "No"} ${SPORT_NAMES[sport].toLowerCase()} ${n === 1 ? one : many}`,
    v.where && inCountry(v.where),
    v.month && `in ${monthLabel(v.month)}`,
    v.level && LEVEL_PHRASES[v.level],
  ]
    .filter(Boolean)
    .join(" ");
}

export default async function TripsPage({ searchParams }: Props) {
  const { sport, values } = parseSearch(await searchParams);
  const [{ listings }, underway, rates] = await Promise.all([getHomeData(), getUnderway(), getRates()]);
  const all = listings.filter((l) => l.sports.includes(sport));
  resolveWhere(values, all.map((l) => l.country));

  // filter the dates, then show each trip once with the dates that passed. The price goes first: the
  // bar and the chips count what's left under it.
  const max = parseMax(values.max);
  const affordable = (t: Listing) => !max || withinMax(t, max, rates) === true;
  const forSport = all.filter(affordable);
  const tiles = forSport.filter((t) => matchesTile(t, values));
  const soonest = groupTrips(tiles);
  const trips = values.sort === "price" ? cheapestFirst(soonest, rates) : soonest;
  const counts = tripCounts(tiles, underway.filter((t) => affordable(t) && matchesTile(t, values)));
  // trips the maximum leaves out only because there is no price to compare with it
  const unpriced = max ? programCount(all.filter((t) => matchesTile(t, values) && withinMax(t, max, rates) === null)) : 0;
  const active = (Object.entries(values) as [SearchKey, string][]).filter(([k]) => k !== "courts" && k !== "sort");

  const forOperators = forSport.filter((t) => matchesTile(t, values, "operator"));
  const operators = [...new Set(forOperators.map((t) => t.organizer).filter((o): o is string => !!o))]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({ name, trips: programCount(forOperators.filter((t) => t.organizer === name)) }));

  return (
    <main className={CONTAINER}>
      <SearchBar key={JSON.stringify([sport, values])} mode="programs" sport={sport} tiles={forSport} venues={[]} initial={values} placement="page" />
      <PageHeader
        className="mt-8"
        title={heading(trips.length, sport, values)}
        titleClass={H1_RESULTS}
        intro={trips.length > 0 && countLine(counts)}
        introClass="mt-2 text-ink-soft"
        aside={<SportPills sport={sport} mode="programs" values={values} />}
        asideFirst
      />
      <CountryChips sport={sport} values={values} tiles={forSport.filter((t) => matchesTile(t, values, "where"))} />
      <RefineBar sport={sport} values={values} operators={operators} />
      <FilterChips sport={sport} mode="programs" values={values} active={active} />
      {unpriced > 0 && (
        <p className="mt-4 text-[0.9375rem] text-ink-soft">
          {unpriced} more {unpriced === 1 ? "trip has" : "trips have"} no price we can compare, so {unpriced === 1 ? "it isn't" : "they aren't"} shown.
        </p>
      )}
      {trips.length === 0 ? (
        <Empty sport={sport} mode="programs" values={values} active={active} />
      ) : (
        <ul className={`mt-8 ${TILE_GRID}`}>
          {trips.map((trip) => (
            <li key={trip.programSlug}>
              <TripCard trip={trip} sport={sport} showFormat={!values.format} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
