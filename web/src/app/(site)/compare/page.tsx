import type { Metadata } from "next";
import Link from "next/link";
import { CONTAINER, H1 } from "@/components/Browse";
import { AddMore, CompareStart, ForgetUnlisted, RemoveFromCompare } from "@/components/CompareControls";
import { Court } from "@/components/Court";
import { Money } from "@/components/Currency";
import { SafeImage } from "@/components/SafeImage";
import { MAX_COMPARE, comparedSlugs, lengths, priceFrom } from "@/lib/compare";
import { getProgram, programSlugs } from "@/lib/db";
import { CATEGORY_NAMES, PRICE_UNIT_NAMES, SESSION_STATUS, dateRange, levelLabel, placeLabel, ratioLabel } from "@/lib/format";
import { notIncluded } from "@/lib/not-included";
import { tripAlt, withBrand } from "@/lib/seo";
import { SPORT_NAMES, type ProgramDetail, type Sport } from "@/lib/sports";
import { SURFACES } from "@/lib/surfaces";
import { BTN_OUTLINE, LINK } from "@/lib/ui";

type Props = { searchParams: Promise<{ t?: string | string[] }> };

// One address per pick of trips, all showing what the trips' own pages say, so none is for search engines.
export const metadata: Metadata = {
  title: withBrand("Compare trips"),
  description: "Up to four tennis, pickleball or padel trips side by side.",
  alternates: { canonical: "/compare" },
  robots: { index: false, follow: true },
};

const SHOWN_DATES = 3;

// What an operator doesn't say, we say it doesn't.
const NotStated = () => <span className="text-ink-soft">Not stated</span>;

const list = (items: string[]) =>
  items.length > 0 && (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item} className="first-letter:uppercase">
          {item}
        </li>
      ))}
    </ul>
  );

function Dates({ program }: { program: ProgramDetail }) {
  const more = program.sessions.length - SHOWN_DATES;
  if (program.sessions.length === 0) return program.scheduleNotes ?? <NotStated />;
  return (
    <ul className="space-y-1.5">
      {program.sessions.slice(0, SHOWN_DATES).map((s) => (
        <li key={s.start}>
          <Link href={`/programs/${program.slug}?date=${s.start}`} className={LINK}>
            {dateRange({ start: s.start, end: s.end, scheduleNotes: null })}
          </Link>
          <span className="mt-0.5 flex items-center gap-1.5 text-[0.8125rem] text-ink-soft">
            <span aria-hidden="true" className={`size-2 rounded-full ${SESSION_STATUS[s.status].dot}`} />
            {SESSION_STATUS[s.status].label}
          </span>
        </li>
      ))}
      {more > 0 && (
        <li>
          <Link href={`/programs/${program.slug}#dates`} className={LINK}>
            {more} more {more === 1 ? "date" : "dates"}
          </Link>
        </li>
      )}
    </ul>
  );
}

function Price({ program }: { program: ProgramDetail }) {
  const amount = priceFrom(program);
  if (amount == null || !program.currency) return <NotStated />;
  return (
    <>
      <span className="text-[1.125rem] font-extrabold">
        <Money amount={amount} currency={program.currency} />
      </span>
      {program.priceUnit && <span className="block text-[0.8125rem] text-ink-soft">{PRICE_UNIT_NAMES[program.priceUnit]}</span>}
    </>
  );
}

// The rows, in the order people decide: what and where, when, how much, then the coaching. A row that
// comes back empty reads "Not stated".
const ROWS: [label: string, value: (p: ProgramDetail) => React.ReactNode][] = [
  ["Sport", (p) => p.sports.map((s) => SPORT_NAMES[s as Sport] ?? s).join(", ")],
  ["Where", (p) => placeLabel(p)],
  [
    "Operator",
    (p) =>
      p.operatorSlug ? (
        <Link href={`/operators/${p.operatorSlug}`} className={LINK}>
          {p.organizer}
        </Link>
      ) : (
        p.organizer
      ),
  ],
  ["Next dates", (p) => <Dates program={p} />],
  ["Length", (p) => lengths(p).join(", ")],
  ["Price from", (p) => <Price program={p} />],
  ["Level", (p) => p.level.length > 0 && levelLabel(p.level)],
  ["Format", (p) => CATEGORY_NAMES[p.category]],
  ["Coaching", (p) => p.coachingHours && `${p.coachingHours} ${p.coachingHours === 1 ? "hour" : "hours"}`],
  ["Group size", (p) => list([p.ratio && ratioLabel(p.ratio), p.capacity && `Up to ${p.capacity} players`].filter((v): v is string => !!v))],
  ["Included", (p) => list(p.inclusions)],
  ["Not included", (p) => list(notIncluded(p))],
];

// The label column stays put while the trips scroll under it on a phone.
const LABEL = "sticky left-0 z-10 w-[6.5rem] min-w-[6.5rem] bg-white pr-3 text-left align-top sm:w-[10rem] sm:min-w-[10rem]";
const CELL = "min-w-[13rem] px-3 align-top sm:px-4";

export default async function ComparePage({ searchParams }: Props) {
  const asked = comparedSlugs((await searchParams).t);
  const listed = new Set(asked.length ? await programSlugs() : []);
  const programs = (await Promise.all(asked.filter((slug) => listed.has(slug)).map((slug) => getProgram(slug)))).filter((p) => p !== null);
  const slugs = programs.map((p) => p.slug);
  const unlisted = asked.filter((slug) => !slugs.includes(slug));

  return (
    <main className={CONTAINER}>
      <h1 className={`mt-6 ${H1}`}>Compare trips</h1>
      {unlisted.length > 0 && (
        <p className="mt-3 text-ink-soft">
          {unlisted.length === 1 ? "1 trip in this comparison is" : `${unlisted.length} trips in this comparison are`} no longer listed.
          <ForgetUnlisted slugs={unlisted} />
        </p>
      )}
      {programs.length === 0 ? (
        <CompareStart asked={asked.length > 0} />
      ) : (
        <>
          <p className="mt-3 text-ink-soft">
            {programs.length < MAX_COMPARE ? (
              <>
                You can compare up to {MAX_COMPARE}.{" "}
                <AddMore slugs={slugs} /> to add more.
              </>
            ) : (
              "Dates and prices come from each operator and can change."
            )}
          </p>
          {/* focusable, so the keyboard can scroll it too */}
          <div role="region" aria-label="Trips side by side" tabIndex={0} className="relative mt-8 -mr-4 overflow-x-auto pr-4 sm:mr-0 sm:pr-0">
            <table className="w-full table-fixed border-separate border-spacing-0 text-[0.9375rem]" style={{ maxWidth: `${10 + programs.length * 24}rem` }}>
              <caption className="sr-only">The chosen trips side by side</caption>
              <thead>
                <tr>
                  <td className={LABEL} />
                  {programs.map((p) => {
                    const sport = (p.sports[0] ?? "tennis") as Sport;
                    return (
                      <th key={p.slug} scope="col" className={`${CELL} w-[14rem] pb-5 text-left font-normal`}>
                        <div className="relative aspect-[3/2] overflow-hidden rounded-2xl" style={{ backgroundColor: SURFACES[sport].surround }}>
                          {p.photos[0] ? (
                            <SafeImage sport={sport} src={p.photos[0]} alt={tripAlt(p)} fill sizes="(min-width: 640px) 25vw, 60vw" className="object-cover" />
                          ) : (
                            <Court sport={sport} className="absolute inset-0 m-auto h-full w-[78%]" />
                          )}
                          <RemoveFromCompare slug={p.slug} title={p.title} slugs={slugs} />
                        </div>
                        <Link href={`/programs/${p.slug}`} className="mt-3 block text-[1.0625rem] leading-snug font-extrabold text-balance underline decoration-transparent decoration-[1.5px] underline-offset-4 transition-colors hover:decoration-current">
                          {p.title}
                        </Link>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([label, value]) => (
                  <tr key={label}>
                    <th scope="row" className={`${LABEL} border-t border-rule py-3.5 font-extrabold`}>
                      {label}
                    </th>
                    {programs.map((p) => (
                      <td key={p.slug} className={`${CELL} border-t border-rule py-3.5`}>
                        {value(p) || <NotStated />}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className={`${LABEL} border-t border-rule`} />
                  {programs.map((p) => (
                    <td key={p.slug} className={`${CELL} border-t border-rule py-5`}>
                      <Link href={`/programs/${p.slug}`} aria-label={`View ${p.title}`} className={`px-5 py-2.5 ${BTN_OUTLINE}`}>
                        View trip
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
