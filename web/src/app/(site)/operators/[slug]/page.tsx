import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CONTAINER, H1 } from "@/components/Browse";
import { ExternalIcon } from "@/components/icons";
import { JsonLd } from "@/components/JsonLd";
import { LinkIcon } from "@/components/LinkIcon";
import { OperatorLogo } from "@/components/OperatorLogo";
import { OperatorTrips } from "@/components/OperatorTrips";
import { RatingBadges } from "@/components/Ratings";
import { countryLabel } from "@/lib/country-info";
import { tripCounts } from "@/lib/counts";
import { getRates } from "@/lib/currency";
import { getHomeData, getOperator, getOperators, getUnderway } from "@/lib/db";
import { breadcrumbs, operatorData } from "@/lib/jsonld";
import { landingHref, landingPages } from "@/lib/landing";
import { operatorLogo, operatorProfile, telHref } from "@/lib/operators";
import { withBrand } from "@/lib/seo";
import { SPORTS, SPORT_NAMES, type Sport } from "@/lib/sports";
import { coverPhoto, programCount } from "@/lib/tiles";
import { BTN_OUTLINE, BTN_PRIMARY, LINK, LINK_QUIET, PILL } from "@/lib/ui";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getOperators()).map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const operator = await getOperator(slug);
  if (!operator) return {};
  const title = withBrand(`${operator.name}: trips and camps`);
  const description = operator.description ?? `Tennis, pickleball and padel trips run by ${operator.name}.`;
  const mine = new Set(operator.programSlugs);
  const photo = coverPhoto((await getHomeData()).listings.filter((t) => mine.has(t.programSlug)));
  return {
    title,
    description,
    alternates: { canonical: `/operators/${slug}` },
    // a photo from one of their trips, else the site-wide image
    openGraph: { title, description, images: [photo ?? "/opengraph-image"] },
  };
}

// "Visit Aurora Anguilla Resort & Golf Club" is too long for a button on a phone, but still wraps
const VISIT = `px-6 py-3 text-[1rem] text-center ${BTN_PRIMARY}`;

export default async function OperatorPage({ params }: Props) {
  const operator = await getOperator((await params).slug);
  if (!operator) notFound();
  const [{ listings }, underway, rates] = await Promise.all([getHomeData(), getUnderway(), getRates()]);
  const mine = new Set(operator.programSlugs);
  const tiles = listings.filter((t) => mine.has(t.programSlug));
  const counts = tripCounts(tiles, underway);
  const sports = SPORTS.filter((s) => tiles.some((t) => t.sports.includes(s)));
  const profile = operatorProfile(operator);
  // busiest country first, each with how many of their trips run there
  const countries = [...new Set(tiles.map((t) => t.country).filter((c): c is string => !!c))]
    .map((country) => ({ country, trips: programCount(tiles.filter((t) => t.country === country)) }))
    .sort((a, b) => b.trips - a.trips || a.country.localeCompare(b.country));
  const destinations = new Set(landingPages(listings).filter((p) => p.kind === "destination").map(landingHref));

  return (
      <main className={CONTAINER}>
        <JsonLd
          data={[
            breadcrumbs([
              { name: "Home", href: "/" },
              { name: "Operators", href: "/operators" },
              { name: operator.name, href: `/operators/${operator.slug}` },
            ]),
            operatorData({ ...operator, website: profile.website, description: profile.bio }, sports, operatorLogo(operator.slug)?.file),
          ]}
        />
        <Link href="/operators" className={`inline-flex items-center gap-1.5 text-[0.9375rem] ${LINK_QUIET}`}>
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
            <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          All operators
        </Link>

        <header className="mt-5 grid gap-y-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-x-12">
          <div>
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-6">
              <OperatorLogo slug={operator.slug} name={operator.name} size="lg" />
              <div className="min-w-0">
                <h1 className={H1}>{operator.name}</h1>
                <p className="mt-2.5 text-[0.9375rem] text-ink-soft">
                  {[sports.map((s) => SPORT_NAMES[s as Sport]).join(", "), profile.base && `Based in ${profile.base}`].filter(Boolean).join(" · ")}
                </p>
              </div>
            </div>
            {profile.bio && <p className="mt-6 max-w-[65ch] text-[1.0625rem] leading-relaxed">{profile.bio}</p>}
            {(profile.website || profile.reviews.length > 0) && (
              <div className="mt-6 flex flex-wrap gap-3">
                {profile.website && (
                  <a href={profile.website} target="_blank" rel="noopener noreferrer" className={VISIT}>
                    Visit {operator.name}
                    <ExternalIcon className="size-[18px] shrink-0" />
                  </a>
                )}
                {profile.reviews.map((r) => (
                  <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" className={`px-5 py-3 text-[1rem] ${BTN_OUTLINE}`}>
                    Read reviews on {r.site}
                  </a>
                ))}
              </div>
            )}
            {(profile.email || profile.phone) && (
              <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem]">
                {profile.email && (
                  <a href={`mailto:${profile.email}`} className={`break-all ${LINK}`}>
                    {profile.email}
                  </a>
                )}
                {profile.phone && (
                  <a href={telHref(profile.phone)} className={LINK}>
                    {profile.phone}
                  </a>
                )}
              </p>
            )}
            <RatingBadges ratings={operator.ratings} className="mt-6" />
          </div>

          <div className="rounded-3xl bg-mist p-6 sm:p-7">
            <dl aria-label="Their trips in numbers" className="grid grid-cols-3 gap-x-4">
              {[
                [counts.trips, counts.trips === 1 ? "trip" : "trips"],
                [counts.dates, counts.dates === 1 ? "upcoming date" : "upcoming dates"],
                [counts.countries, counts.countries === 1 ? "country" : "countries"],
              ].map(([value, label]) => (
                <div key={label} className="flex flex-col">
                  <dt className="order-last mt-1.5 text-[0.9375rem] leading-snug text-ink-soft">{label}</dt>
                  <dd className="text-[2rem] leading-none font-black tracking-[-0.03em] tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            {countries.length > 0 && (
              <div className="mt-6 border-t border-ink/10 pt-5">
                <h2 className="text-[0.8125rem] font-extrabold">Where they run trips</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {countries.map(({ country, trips }) => {
                    const href = landingHref({ kind: "destination", country });
                    const label = (
                      <>
                        <LinkIcon country={country} />
                        {countryLabel(country)}
                        <span className="font-normal text-ink-soft tabular-nums">{trips}</span>
                      </>
                    );
                    return (
                      <li key={country}>
                        {destinations.has(href) ? (
                          <Link href={href} className={`px-3.5 py-1.5 text-[0.9375rem] ${PILL}`}>
                            {label}
                          </Link>
                        ) : (
                          // too few trips there for a page of its own, so it isn't a link and doesn't look like one
                          <span className="inline-flex items-center gap-2 px-1.5 py-1.5 text-[0.9375rem] font-semibold">{label}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </header>

        <OperatorTrips tiles={tiles} rates={rates} />

        <p className="mt-14 border-t border-rule pt-6 text-[0.9375rem] text-ink-soft">
          Run {operator.name}?{" "}
          <Link href="/list-your-program" className={LINK}>
            Suggest an update
          </Link>
        </p>
      </main>
  );
}
