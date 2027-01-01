import type { Metadata } from "next";
import Link from "next/link";
import { CONTAINER, H1 } from "@/components/Browse";
import { AddMore, CompareStart, ForgetUnlisted, RemoveFromCompare } from "@/components/CompareControls";
import { Court } from "@/components/Court";
import { Money } from "@/components/Currency";
import { DatePicker } from "@/components/DatePicker";
import { OperatorMark } from "@/components/OperatorMark";
import { PillArrow } from "@/components/PillLink";
import { SafeImage } from "@/components/SafeImage";
import { MAX_COMPARE, comparedSlugs, lengths, priceFrom } from "@/lib/compare";
import { getProgram, programSlugs } from "@/lib/db";
import { CATEGORY_NAMES, PRICE_UNIT_NAMES, dateRange, levelLabel, placeLabel, ratioLabel } from "@/lib/format";
import { notIncluded } from "@/lib/not-included";
import { withBrand } from "@/lib/seo";
import { SPORT_NAMES, type ProgramDetail, type Sport } from "@/lib/sports";
import { SURFACES } from "@/lib/surfaces";
import { BTN_GHOST, BTN_OUTLINE, PILL } from "@/lib/ui";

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

// Each date is a pill that opens the trip on it, with its availability as a tinted label at the end.
const STATUS_LABEL = {
  available: { text: "Available", tint: "bg-ok-soft text-ok-ink" },
  waitlist: { text: "Waitlist", tint: "bg-warn-soft text-warn-ink" },
  sold_out: { text: "Sold out", tint: "bg-rule text-ink-soft" },
} as const;

function Dates({ program }: { program: ProgramDetail }) {
  const more = program.sessions.length - SHOWN_DATES;
  if (program.sessions.length === 0) return program.scheduleNotes ?? <NotStated />;
  const thisYear = new Date().getUTCFullYear();
  return (
    <ul className="-my-1 flex flex-col items-start gap-2">
      {program.sessions.slice(0, SHOWN_DATES).map((s) => {
        // this year goes without saying, which keeps a pill inside its column on a phone
        const range = dateRange({ start: s.start, end: s.end, scheduleNotes: null }).replaceAll(` ${thisYear}`, "");
        const { text, tint } = STATUS_LABEL[s.status];
        return (
          <li key={s.start}>
            <Link
              href={`/programs/${program.slug}?date=${s.start}`}
              className={`py-1 pr-1 pl-3 text-[0.875rem] ${PILL} ${s.status === "sold_out" ? "text-ink-soft" : ""}`}
            >
              {range}
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[0.75rem] ${tint}`}>{text}</span>
            </Link>
          </li>
        );
      })}
      {more > 0 && (
        <li>
          {/* every date, without leaving the comparison */}
          <DatePicker dates={program.sessions} path={`/programs/${program.slug}`} title={program.title} className={`px-3 py-1.5 text-[0.875rem] ${BTN_GHOST}`}>
            +{more} more {more === 1 ? "date" : "dates"}
          </DatePicker>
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
// comes back empty reads "Not stated". A row of lists lines up at the top; the rest are centred, so a place
// that runs to two lines doesn't leave its neighbours hanging.
const ROWS: [label: string, value: (p: ProgramDetail) => React.ReactNode, tall?: true][] = [
  ["Sport", (p) => p.sports.map((s) => SPORT_NAMES[s as Sport] ?? s).join(", ")],
  ["Where", (p) => placeLabel(p)],
  [
    "Operator",
    (p) =>
      p.operatorSlug ? (
        <Link href={`/operators/${p.operatorSlug}`} className={`py-1 pr-3 pl-1 text-[0.875rem] ${PILL}`}>
          <OperatorMark slug={p.operatorSlug} name={p.organizer} size={24} round />
          {p.organizer}
        </Link>
      ) : (
        p.organizer
      ),
  ],
  ["Next dates", (p) => <Dates program={p} />, true],
  ["Length", (p) => lengths(p).join(", ")],
  ["Price from", (p) => <Price program={p} />],
  ["Level", (p) => p.level.length > 0 && levelLabel(p.level)],
  ["Format", (p) => CATEGORY_NAMES[p.category]],
  ["Coaching", (p) => p.coachingHours && `${p.coachingHours} ${p.coachingHours === 1 ? "hour" : "hours"}`],
  ["Group size", (p) => list([p.ratio && ratioLabel(p.ratio), p.capacity && `Up to ${p.capacity} players`].filter((v): v is string => !!v))],
  ["Included", (p) => list(p.inclusions), true],
  ["Not included", (p) => list(notIncluded(p)), true],
];

// The label column stays put while the trips scroll under it on a phone. It's the only column with a width:
// the trips share the rest, so spare room on a wide screen goes to them and not to a gap after the labels.
const LABEL = "sticky left-0 z-10 w-[6.5rem] bg-white pr-2 text-left sm:w-[8rem]";
const CELL = "px-3 sm:px-4";
const TABLE = "w-full min-w-[calc(6.5rem+var(--trips)*14rem)] max-w-[calc(8rem+var(--trips)*24rem)] table-fixed border-separate border-spacing-0 text-[0.9375rem]";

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
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p className="text-ink-soft">Dates and prices come from each operator and can change.</p>
            {programs.length < MAX_COMPARE && <AddMore slugs={slugs} />}
          </div>
          {/* focusable, so the keyboard can scroll it too */}
          <div role="region" aria-label="Trips side by side" tabIndex={0} className="relative mt-8 -mr-4 overflow-x-auto pr-4 sm:mr-0 sm:pr-0">
            <table className={TABLE} style={{ "--trips": programs.length } as React.CSSProperties}>
              <caption className="sr-only">The chosen trips side by side</caption>
              <thead>
                <tr>
                  <td className={LABEL} />
                  {programs.map((p) => {
                    const sport = (p.sports[0] ?? "tennis") as Sport;
                    return (
                      <th key={p.slug} scope="col" abbr={p.title} className={`${CELL} relative pb-[4.75rem] text-left align-top font-normal`}>
                        {/* one link for the photo, the name and the button, which sits on the cell's floor so the
                            buttons line up whether a name takes two lines or three */}
                        <Link href={`/programs/${p.slug}`} className="group/pill block">
                          <span className="relative block aspect-[3/2] overflow-hidden rounded-2xl" style={{ backgroundColor: SURFACES[sport].surround }}>
                            {p.photos[0] ? (
                              <SafeImage sport={sport} src={p.photos[0]} alt="" fill sizes="(min-width: 640px) 25vw, 60vw" className="object-cover" />
                            ) : (
                              <Court sport={sport} className="absolute inset-0 m-auto h-full w-[78%]" />
                            )}
                          </span>
                          <span className="mt-3 block text-[1.0625rem] leading-snug font-extrabold text-balance">{p.title}</span>
                          <span className={`absolute bottom-5 min-h-10 px-4 py-2 text-[0.9375rem] leading-tight group-hover/pill:border-ink group-hover/pill:bg-mist group-active/pill:bg-rule ${BTN_OUTLINE}`}>
                            View trip
                            <PillArrow />
                          </span>
                        </Link>
                        {/* a button can't sit inside the link, so it's laid over the photo's corner */}
                        <div className="absolute inset-x-3 top-0 h-0 sm:inset-x-4">
                          <RemoveFromCompare slug={p.slug} title={p.title} slugs={slugs} />
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([label, value, tall]) => (
                  <tr key={label} className={tall ? "align-top" : "align-middle"}>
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
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
