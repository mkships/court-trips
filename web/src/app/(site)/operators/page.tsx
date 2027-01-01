import type { Metadata } from "next";
import Link from "next/link";
import { LinkIcon } from "@/components/LinkIcon";
import { PillLink } from "@/components/PillLink";
import { PlusIcon } from "@/components/icons";
import { CONTAINER, H1 } from "@/components/Browse";
import { OPERATOR_GRID, OperatorCard } from "@/components/Cards";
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
        <h1 className={`mt-6 ${H1}`}>Operators</h1>
        <p className="mt-3 max-w-[60ch] text-[1.0625rem] leading-relaxed text-ink-soft">
          The academies, coaches, resorts and tour operators who run the trips on Court Trips. You book directly with them.
        </p>
        {/* for operators, so it's apart from the visitor's filters: across from them, or above them on a phone */}
        <div className="mt-6 flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
          <PillLink href="/for-operators" ask="Run trips yourself?" icon={PlusIcon} className="md:order-last">
            List them free
          </PillLink>
          <nav aria-label="Sport" className="flex flex-wrap gap-2">
            {[undefined, ...SPORTS].map((s) => (
              <Link
                key={s ?? "all"}
                href={s ? `/operators?sport=${s}` : "/operators"}
                aria-current={s === sport ? "page" : undefined}
                className={`px-4 py-1.5 text-[0.9375rem] ${PILL}`}
              >
                <LinkIcon sport={s} />
                {s ? SPORT_NAMES[s as Sport] : "All sports"}
              </Link>
            ))}
          </nav>
        </div>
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
