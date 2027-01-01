import Link from "next/link";
import { Money } from "@/components/Currency";
import { OperatorMark } from "@/components/OperatorMark";
import { dateRange, levelLabel } from "@/lib/format";
import type { Operator, Trip } from "@/lib/sports";
import { PILL } from "@/lib/ui";

// the trip's name leads its row, so it reads as a title: bold, with an underline that fades in
const TITLE = "underline decoration-transparent decoration-[1.5px] underline-offset-4 transition-colors hover:decoration-ink";
const CELL = "px-3 py-3.5 align-top first:pl-0 last:pr-0";

// The same trips as the cards, one line each, to compare side by side: when, from how much, for whom and
// who runs it. Scrolls sideways on a phone.
export function TripTable({ trips, operators, caption }: { trips: Trip[]; operators: Operator[]; caption: string }) {
  const pageOf = (slug: string) => operators.find((o) => o.programSlugs.includes(slug));
  return (
    // focusable, so the keyboard can scroll it too
    <div role="region" aria-label={caption} tabIndex={0} className="mt-5 overflow-x-auto">
      <table className="w-full min-w-[620px] border-y border-rule text-left text-[0.9375rem]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-rule text-[0.8125rem]">
            {["Trip", "Dates", "Price from", "Level", "Operator"].map((name) => (
              <th key={name} scope="col" className={`${CELL} font-extrabold`}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {trips.map((trip) => {
            const operator = pageOf(trip.programSlug);
            const more = trip.dates.length - 1;
            return (
              <tr key={trip.programSlug}>
                <th scope="row" className={`${CELL} font-semibold`}>
                  <Link href={`/programs/${trip.programSlug}`} className={TITLE}>
                    {trip.title}
                  </Link>
                </th>
                <td className={`${CELL} max-w-[260px]`}>
                  {dateRange(trip)}
                  {more > 0 && (
                    <span className="text-ink-soft">
                      {" "}
                      and {more} more {more === 1 ? "date" : "dates"}
                    </span>
                  )}
                </td>
                <td className={`${CELL} tabular-nums`}>
                  {trip.priceFrom != null && trip.currency ? <Money amount={trip.priceFrom} currency={trip.currency} /> : "On request"}
                </td>
                <td className={CELL}>{levelLabel(trip.level)}</td>
                <td className={CELL}>
                  {operator ? (
                    <Link href={`/operators/${operator.slug}`} className={`py-1 pr-3 pl-1 text-[0.875rem] ${PILL}`}>
                      <OperatorMark slug={operator.slug} name={operator.name} size={24} round />
                      {operator.name}
                    </Link>
                  ) : (
                    trip.organizer
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
