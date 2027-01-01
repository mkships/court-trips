import type { Metadata } from "next";
import { CONTAINER, Empty, FilterChips, H1_RESULTS, SURFACE_NAMES, SportPills, inCountry, resolveWhere } from "@/components/Browse";
import { TILE_GRID, VenueCard } from "@/components/Cards";
import { PageHeader } from "@/components/PageHeader";
import { SearchBar } from "@/components/SearchBar";
import { getHomeData } from "@/lib/db";
import { matchesVenue, parseSearch, type SearchKey, type SearchValues } from "@/lib/filters";
import { SPORT_NAMES, type Sport } from "@/lib/sports";
import { coverPhoto, programCount } from "@/lib/tiles";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  // filtered views point search engines at the sport's whole list; tennis is the default, so it has no parameter
  const { sport } = parseSearch(await searchParams);
  const title = `${SPORT_NAMES[sport]} resorts and clubs | Court Trips`;
  const description = `Resorts, hotels, clubs and academies with ${SPORT_NAMES[sport].toLowerCase()} courts, and the coached trips that run at each.`;
  const { listings, venues } = await getHomeData();
  const places = venues.filter((v) => v.courts.some((c) => c.sport === sport));
  const photo = places.find((v) => v.photos.length > 0)?.photos[0] ?? coverPhoto(listings.filter((t) => t.sports.includes(sport)));
  return {
    title,
    description,
    alternates: { canonical: sport === "tennis" ? "/resorts" : `/resorts?sport=${sport}` },
    openGraph: { title, description, images: [photo ?? "/opengraph-image"] },
  };
}

// "3 resorts and clubs with clay tennis courts in Greece"
function heading(n: number, sport: Sport, v: SearchValues) {
  return [
    `${n || "No"} ${n === 1 ? "resort or club" : "resorts and clubs"} with ${v.courts ? `${SURFACE_NAMES[v.courts]} ` : ""}${SPORT_NAMES[sport].toLowerCase()} courts`,
    v.where && inCountry(v.where),
  ]
    .filter(Boolean)
    .join(" ");
}

export default async function ResortsPage({ searchParams }: Props) {
  const { sport, values: all } = parseSearch(await searchParams);
  // only the filters that apply to places
  const values: SearchValues = { where: all.where, courts: all.courts };
  const { listings, venues } = await getHomeData();
  const forSport = venues.filter((v) => v.sports.includes(sport));
  resolveWhere(values, forSport.map((v) => v.country));

  const places = forSport.filter((v) => matchesVenue(v, sport, values));
  const active = (Object.entries(values) as [SearchKey, string | undefined][]).filter((e): e is [SearchKey, string] => !!e[1]);

  return (
    <main className={CONTAINER}>
      <SearchBar key={JSON.stringify([sport, values])} mode="places" sport={sport} tiles={[]} venues={forSport} initial={values} placement="page" />
      <PageHeader
        className="mt-8"
        title={heading(places.length, sport, values)}
        titleClass={H1_RESULTS}
        intro={places.length > 0 && "Places with courts on site. Each page shows the coached trips that run there."}
        introClass="mt-2 text-ink-soft"
        aside={<SportPills sport={sport} mode="places" values={values} />}
        asideFirst
      />
      <FilterChips sport={sport} mode="places" values={values} active={active} />
      {places.length === 0 ? (
        <Empty sport={sport} mode="places" values={values} active={active} />
      ) : (
        <ul className={`mt-8 ${TILE_GRID}`}>
          {places.map((v) => (
            <li key={v.slug}>
              <VenueCard venue={v} sport={sport} trips={programCount(listings.filter((t) => t.venueSlug === v.slug))} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
