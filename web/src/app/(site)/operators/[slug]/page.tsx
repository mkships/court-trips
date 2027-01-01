import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PillLink } from "@/components/PillLink";
import { CONTAINER, H1 } from "@/components/Browse";
import { CompareIcon, ExternalIcon, FlagIcon, MailIcon, PencilIcon, PhoneIcon, SuitcaseIcon } from "@/components/icons";
import { JsonLd } from "@/components/JsonLd";
import { LinkIcon } from "@/components/LinkIcon";
import { OperatorLogo } from "@/components/OperatorLogo";
import { OperatorTrips } from "@/components/OperatorTrips";
import { RatingBadges, Star } from "@/components/Ratings";
import { countryLabel } from "@/lib/country-info";
import { tripCounts } from "@/lib/counts";
import { getRates } from "@/lib/currency";
import { getHomeData, getOperator, getOperators, getUnderway } from "@/lib/db";
import { searchHref } from "@/lib/filters";
import { breadcrumbs, operatorData } from "@/lib/jsonld";
import { landingHref, landingPages } from "@/lib/landing";
import { operatorLogo, operatorProfile, telHref } from "@/lib/operators";
import { withBrand } from "@/lib/seo";
import { SPORTS, SPORT_NAMES, type Sport } from "@/lib/sports";
import { busiestCountries, coverPhoto } from "@/lib/tiles";
import { BTN_OUTLINE, BTN_PRIMARY, LINK_QUIET, PILL } from "@/lib/ui";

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

// full width on a phone, where "Visit Aurora Anguilla Resort & Golf Club" takes two lines
const ACTION = `px-5 py-3 text-[1rem] ${BTN_OUTLINE}`;

export default async function OperatorPage({ params }: Props) {
  const operator = await getOperator((await params).slug);
  if (!operator) notFound();
  const [{ listings }, underway, rates] = await Promise.all([getHomeData(), getUnderway(), getRates()]);
  const mine = new Set(operator.programSlugs);
  const tiles = listings.filter((t) => mine.has(t.programSlug));
  const counts = tripCounts(tiles, underway);
  const sports = SPORTS.filter((s) => tiles.some((t) => t.sports.includes(s)));
  const profile = operatorProfile(operator);
  const countries = busiestCountries(tiles);
  // an operator whose dates are on request has none to count
  const stats = [
    { icon: SuitcaseIcon, value: counts.trips, label: counts.trips === 1 ? "trip" : "trips" },
    { icon: CompareIcon, value: counts.dates, label: counts.dates === 1 ? "upcoming date" : "upcoming dates" },
    { icon: FlagIcon, value: counts.countries, label: counts.countries === 1 ? "country" : "countries" },
  ].filter((s) => s.value > 0);
  const actions = profile.website || profile.phone || profile.email || profile.reviews.length > 0;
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
            {/* every way to reach them in one row: their site first, then phone, email and reviews */}
            {actions && (
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {profile.website && (
                  <a href={profile.website} target="_blank" rel="noopener noreferrer" className={`px-6 py-3 text-[1rem] text-center ${BTN_PRIMARY}`}>
                    Visit {operator.name}
                    <ExternalIcon className="size-[18px]" />
                  </a>
                )}
                {profile.phone && (
                  <a href={telHref(profile.phone)} className={ACTION}>
                    <PhoneIcon className="size-[18px]" />
                    <span className="sr-only">Call</span>
                    {profile.phone}
                  </a>
                )}
                {profile.email && (
                  <a href={`mailto:${profile.email}`} className={ACTION}>
                    <MailIcon className="size-[18px]" />
                    <span className="sr-only">Email</span>
                    {profile.email}
                  </a>
                )}
                {profile.reviews.map((r) => (
                  <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" className={ACTION}>
                    <Star className="size-[18px] text-warn" />
                    Reviews on {r.site}
                  </a>
                ))}
              </div>
            )}
            <RatingBadges ratings={operator.ratings} className="mt-6" />
          </div>

          <div className="rounded-3xl bg-mist p-4 sm:p-7">
            {/* equal columns with a rule between them, whatever the figures' lengths */}
            <dl aria-label="Their trips in numbers" className="grid auto-cols-fr grid-flow-col divide-x divide-ink/10">
              {stats.map(({ icon: Icon, value, label }) => (
                <div key={label} className="flex flex-col items-center py-1 text-center">
                  <Icon className="size-8" />
                  <dt className="order-last mt-1.5 text-[0.8125rem] leading-snug whitespace-nowrap text-ink-soft sm:text-[0.9375rem]">{label}</dt>
                  <dd className="mt-2.5 text-[2rem] leading-none font-black tracking-[-0.03em] tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            {countries.length > 0 && (
              <div className="mt-6 border-t border-ink/10 pt-5">
                <h2 className="text-[0.8125rem] font-extrabold">Where they run trips</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {countries.map(({ country, trips }) => {
                    const page = landingHref({ kind: "destination", country });
                    // too few trips there for a page of its own: search for them instead
                    const sport = (tiles.find((t) => t.country === country)?.sports[0] ?? "tennis") as Sport;
                    const href = destinations.has(page) ? page : searchHref(sport, "programs", { where: country });
                    return (
                      <li key={country}>
                        <Link href={href} className={`px-3.5 py-1.5 text-[0.9375rem] ${PILL}`}>
                          <LinkIcon country={country} />
                          {countryLabel(country)}
                          <span className="font-normal text-ink-soft tabular-nums">{trips}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </header>

        <OperatorTrips tiles={tiles} rates={rates} />

        <p className="mt-14 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-rule pt-6 text-[0.9375rem] text-ink-soft">
          Run {operator.name}?
          <PillLink href="/list-your-program" icon={PencilIcon}>
            Suggest an update
          </PillLink>
        </p>
      </main>
  );
}
