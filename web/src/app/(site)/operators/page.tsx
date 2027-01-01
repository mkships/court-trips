import type { Metadata } from "next";
import Link from "next/link";
import { CONTAINER, SPORT_NAV } from "@/components/Browse";
import { OPERATOR_GRID, OperatorCard } from "@/components/Cards";
import { PlusIcon } from "@/components/icons";
import { LinkIcon } from "@/components/LinkIcon";
import { INTRO, PageHeader } from "@/components/PageHeader";
import { PillLink } from "@/components/PillLink";
import { getHomeData, getOperators } from "@/lib/db";
import { withBrand } from "@/lib/seo";
import { SPORTS, SPORT_NAMES, type Sport } from "@/lib/sports";
import { coverPhoto } from "@/lib/tiles";
import { PILL } from "@/lib/ui";

type Props = { searchParams: Promise<{ sport?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { sport: raw } = await searchParams;
  const sport = SPORTS.find((s) => s === raw);
  const title = withBrand(`${sport ? `${SPORT_NAMES[sport]} trip` : "Tennis, pickleball and padel trip"} operators`);
  const description = "The academies, coaches, resorts and tour operators behind the tennis, pickleball and padel trips on Court Trips.";
  const { listings } = await getHomeData();
  const photo = coverPhoto(sport ? listings.filter((t) => t.sports.includes(sport)) : listings);
  return {
    title,
    description,
    alternates: { canonical: sport ? `/operators?sport=${sport}` : "/operators" },
    openGraph: { title, description, images: [photo ?? "/opengraph-image"] },
  };
}

export const revalidate = 3600;

export default async function OperatorsPage({ searchParams }: Props) {
  const { sport: raw } = await searchParams;
  const sport = SPORTS.find((s) => s === raw);
  const [operators, { listings }] = await Promise.all([getOperators(), getHomeData()]);
  const tilesOf = (slugs: string[]) => {
    const mine = new Set(slugs);
    return listings.filter((t) => mine.has(t.programSlug));
  };
  const shown = operators
    .map((o) => ({ operator: o, tiles: tilesOf(o.programSlugs) }))
    .filter(({ tiles }) => !sport || tiles.some((t) => t.sports.includes(sport)));

  return (
      <main className={CONTAINER}>
        <PageHeader
          className="mt-6"
          title="Operators"
          introClass={`mt-3 text-ink-soft ${INTRO}`}
          intro={
            <>
              The academies, coaches, resorts and tour operators who run the trips on Court Trips. You book directly with them.
            </>
          }
          action={
            <PillLink href="/for-operators" ask="Run trips yourself?" icon={PlusIcon}>
              List them free
            </PillLink>
          }
          aside={
            <nav aria-label="Sport" className={`max-lg:mt-6 ${SPORT_NAV}`}>
              {[undefined, ...SPORTS].map((s) => (
                <Link
                  key={s ?? "all"}
                  href={s ? `/operators?sport=${s}` : "/operators"}
                  aria-current={s === sport ? "page" : undefined}
                  className={`px-4 py-1.5 text-[0.9375rem] whitespace-nowrap lg:max-xl:px-2 ${PILL}`}
                >
                  {/* no room for the courts beside four labels on a small laptop */}
                  <span className="contents lg:max-xl:hidden">
                    <LinkIcon sport={s} />
                  </span>
                  {s ? SPORT_NAMES[s as Sport] : "All sports"}
                </Link>
              ))}
            </nav>
          }
        />
        {shown.length === 0 ? (
          <p className="mt-10 text-ink-soft">No operators here yet.</p>
        ) : (
          <ul className={`mt-8 ${OPERATOR_GRID}`}>
            {shown.map(({ operator, tiles }) => (
              <li key={operator.slug}>
                <OperatorCard operator={operator} tiles={tiles} />
              </li>
            ))}
          </ul>
        )}
      </main>
  );
}
