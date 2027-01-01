import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PillLink } from "@/components/PillLink";
import { CONTAINER, H1 } from "@/components/Browse";
import { TripCard } from "@/components/Cards";
import { CAROUSEL_ITEM, Carousel } from "@/components/Carousel";
import { OperatorMark } from "@/components/OperatorMark";
import { AboutOperator } from "@/components/program/AboutOperator";
import { BookingCard, MobileBookingBar } from "@/components/program/BookingCard";
import { FactList } from "@/components/program/FactList";
import { DateTable } from "@/components/program/DateTable";
import { Gallery } from "@/components/program/Gallery";
import { Inclusions } from "@/components/program/Inclusions";
import { ReportListing } from "@/components/program/ReportListing";
import { VenueBlock } from "@/components/program/VenueBlock";
import { CalendarIcon, CategoryIcon, ClinicIcon, CourtIcon, LevelIcon, MoonIcon, PeopleIcon, PinIcon } from "@/components/icons";
import { JsonLd } from "@/components/JsonLd";
import { Crumbs } from "@/components/Landing";
import { countryLabel } from "@/lib/country-info";
import { getRates } from "@/lib/currency";
import { CATEGORY_NAMES, PRICE_UNIT_NAMES, levelLabel, longDay, placeLabel } from "@/lib/format";
import { getHomeData, getOperator, getProgram, getVenue, programSlugs } from "@/lib/db";
import { breadcrumbs, tripData, type Crumb } from "@/lib/jsonld";
import { landingAt, landingHref } from "@/lib/landing";
import { notIncluded } from "@/lib/not-included";
import { RatingBadges } from "@/components/Ratings";
import { TripActions } from "@/components/Shortlist";
import { placedTitle, tripAlt, tripDescription } from "@/lib/seo";
import { similarTrips } from "@/lib/similar";
import { SPORTS, SPORT_NAMES, type ProgramDetail, type Sport } from "@/lib/sports";
import { tripFacts, type TripFact } from "@/lib/trip-facts";
import { H2, PILL, SUBSECTION } from "@/lib/ui";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ date?: string }>;
};

const FACT_ICONS: Record<TripFact["kind"], typeof MoonIcon> = {
  coaching: ClinicIcon,
  group: PeopleIcon,
  stay: MoonIcon,
  length: CalendarIcon,
  rating: RatingIcon,
  courts: CourtIcon,
};

// Prerendered at build, then refreshed hourly so edits show up and past dates drop off.
export const revalidate = 3600;

export async function generateStaticParams() {
  return (await programSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const program = await getProgram(slug);
  if (!program) return {};
  const title = placedTitle(program.title, program);
  const description = tripDescription(program);
  return {
    title,
    description,
    // one address per trip, whichever date a tile linked to
    alternates: { canonical: `/programs/${slug}` },
    // A page's own openGraph replaces the site-wide one, image included, so programs without photos
    // name the site-wide court image themselves.
    openGraph: { title, description, images: [program.photos[0] ?? "/opengraph-image"] },
  };
}

// The session a tile opened with, else the next bookable one.
function pickSession(program: ProgramDetail, date?: string) {
  return (
    program.sessions.find((s) => s.start === date) ??
    program.sessions.find((s) => s.status !== "sold_out") ??
    program.sessions[0] ??
    null
  );
}

export default async function ProgramPage({ params, searchParams }: Props) {
  const program = await getProgram((await params).slug);
  if (!program) notFound();
  const session = pickSession(program, (await searchParams).date);
  const sport = program.sports[0] as Sport;
  const [venue, { listings }, rates, operator] = await Promise.all([
    program.venueSlug ? getVenue(program.venueSlug) : null,
    getHomeData(),
    getRates(),
    program.operatorSlug ? getOperator(program.operatorSlug) : null,
  ]);
  const similar = similarTrips(program, listings, rates);

  const excluded = notIncluded(program);
  const datesPriced = program.sessions.some((s) => s.price != null);
  const facts = tripFacts(program, session).map(({ kind, ...fact }) => ({ ...fact, icon: FACT_ICONS[kind] }));
  const priced = program.priceMin != null || program.sessions.some((s) => s.price != null);

  // the way back up: the sport, then the sport in this country when that has a page of its own
  const place = program.country ? landingAt(landingHref({ kind: "place", sport, country: program.country }), listings) : null;
  const trail: Crumb[] = [
    { name: "Home", href: "/" },
    { name: SPORT_NAMES[sport], href: `/${sport}` },
    ...(place && program.country ? [{ name: countryLabel(program.country), href: landingHref(place) }] : []),
  ];

  return (
    <>
      <main className={CONTAINER}>
        <JsonLd data={breadcrumbs([...trail, { name: program.title, href: `/programs/${program.slug}` }])} />
        <JsonLd data={tripData(program)} />
        <Crumbs crumbs={trail} trail />
        {/* the name has the full width; under it, what the trip is on the left and what to do with it on the right */}
        <h1 className={`mt-4 ${H1}`}>{program.title}</h1>
        <div className="mt-5 flex flex-col gap-x-4 lg:mt-6 gap-y-5 md:flex-row md:items-center md:justify-between">
          <ul className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2 text-[0.9375rem]">
            <li className="flex items-center gap-2 font-semibold">
              <CategoryIcon category={program.category} />
              {CATEGORY_NAMES[program.category]}
            </li>
            <li className="flex items-center gap-2">
              <LevelIcon level={program.level} />
              {levelLabel(program.level)}
            </li>
            <li className="flex items-center gap-2">
              <PinIcon className="size-5 text-ink-soft" />
              {placeLabel(program)}
            </li>
            <li className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-soft">
              {program.operatorSlug ? (
                // the whole badge goes to the operator's page
                <Link href={`/operators/${program.operatorSlug}`} className={`py-1 pr-3.5 pl-1 text-ink ${PILL}`}>
                  <OperatorMark slug={program.operatorSlug} name={program.organizer} round />
                  <span>
                    <span className="font-normal text-ink-soft">Run by</span> {program.organizer}
                  </span>
                </Link>
              ) : (
                <span>
                  Run by <span className="font-semibold text-ink">{program.organizer}</span>
                </span>
              )}
              {program.soldThrough && <span>Sold through {program.soldThrough}</span>}
            </li>
          </ul>
          <TripActions slug={program.slug} title={program.title} className="shrink-0" />
        </div>

        <Gallery photos={program.photos} sport={sport} title={program.title} alt={tripAlt(program)} />

        <div className="mt-8 grid gap-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-x-14">
          <div className="min-w-0">
            <Section title="About this trip">
              <p className="max-w-[65ch] text-[1.0625rem] leading-relaxed">{program.description}</p>
              {program.coaches.length > 0 && (
                <p className="mt-4 text-[1rem] text-ink-soft">
                  Coached by <span className="font-semibold text-ink">{program.coaches.join(" and ")}</span>.
                </p>
              )}
              <FactList label="Key facts" items={facts} className="mt-6" />
            </Section>

            {(program.inclusions.length > 0 || excluded.length > 0) && (
              <Section title="What's included">
                <Inclusions included={program.inclusions} excluded={excluded} />
              </Section>
            )}

            <Section title="Dates and prices" id="dates">
              {/* the table lists bare amounts, so say what they cover: the operator's own notes if
                  there are any, else the price unit. When no date has its own price the table leaves
                  the column out, and this line says it once. */}
              {program.sessions.length > 0 && (!datesPriced || program.priceNotes || program.priceUnit) && (
                <p className="mb-3 max-w-[65ch] text-[0.9375rem] text-ink-soft">
                  {!datesPriced && <span className="font-semibold text-ink">Price on request. </span>}
                  {program.priceNotes ?? (datesPriced && program.priceUnit ? `Prices are ${PRICE_UNIT_NAMES[program.priceUnit]}.` : null)}
                </p>
              )}
              <DateTable program={program} selected={session?.start ?? null} />
              {program.checkedAt && (
                <p className="mt-3 text-[0.9375rem] text-ink-soft">
                  {priced ? "Prices checked" : "Details checked"} on <time dateTime={program.checkedAt}>{longDay(program.checkedAt)}</time>, on the
                  operator&apos;s own page.
                </p>
              )}
            </Section>

            {program.operatorRatings.length > 0 && (
              <Section title={`Ratings for ${program.organizer}`}>
                <RatingBadges ratings={program.operatorRatings} />
              </Section>
            )}

            {(venue || program.venueName) && (
              <Section title="Where you'll play">
                <VenueBlock program={program} venue={venue} sport={sport} />
              </Section>
            )}

            {operator && (
              <Section title="About the operator">
                <AboutOperator
                  operator={operator}
                  sports={SPORTS.filter((s) => listings.some((t) => operator.programSlugs.includes(t.programSlug) && t.sports.includes(s)))}
                />
              </Section>
            )}

            <ReportListing title={program.title} slug={program.slug} />
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-6">
              <BookingCard program={program} session={session} />
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <Carousel
            title="Similar trips"
            action={
              <PillLink href={`/${sport}`}>
                All {SPORT_NAMES[sport].toLowerCase()} trips
              </PillLink>
            }
          >
            {similar.map((trip) => (
              <li key={trip.programSlug} className={CAROUSEL_ITEM}>
                <TripCard trip={trip} sport={sport} />
              </li>
            ))}
          </Carousel>
        )}
      </main>
      <MobileBookingBar program={program} session={session} />
    </>
  );
}

// the three rising bars, as for a level
function RatingIcon(props: { className?: string }) {
  return <LevelIcon level={["advanced"]} {...props} />;
}

function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={`${SUBSECTION} scroll-mt-6 first:mt-0`}>
      <h2 className={`mb-5 ${H2}`}>{title}</h2>
      {children}
    </section>
  );
}
