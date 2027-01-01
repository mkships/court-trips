"use client";

import { useId, useMemo, useState } from "react";
import { TILE_GRID, TripCard } from "@/components/Cards";
import { convert, type Rates } from "@/lib/currency";
import type { Listing, Sport } from "@/lib/sports";
import { groupTrips } from "@/lib/tiles";
import { PILL } from "@/lib/ui";

// with fewer trips than this, everything is already in view
const MIN_TO_SORT = 4;

const monthName = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

// An operator's trips, by the month they start in and in the order the visitor wants.
export function OperatorTrips({ tiles, rates }: { tiles: Listing[]; rates: Rates | null }) {
  const [month, setMonth] = useState("");
  const [order, setOrder] = useState<"soonest" | "price">("soonest");
  const id = useId();
  const months = useMemo(() => [...new Set(tiles.flatMap((t) => (t.start ? [t.start.slice(0, 7)] : [])))].sort(), [tiles]);

  const trips = useMemo(() => {
    const shown = groupTrips(month ? tiles.filter((t) => t.start?.startsWith(month)) : tiles);
    if (order === "soonest") return shown;
    // Compare prices in one currency: the operator's own, which needs no exchange rates when all its
    // trips share it. A trip with no price goes last.
    const own = shown.find((t) => t.currency)?.currency ?? "EUR";
    const price = (t: (typeof shown)[number]) => (t.priceFrom != null && t.currency ? (convert(t.priceFrom, t.currency, own, rates) ?? Infinity) : Infinity);
    return [...shown].sort((a, b) => {
      const [x, y] = [price(a), price(b)];
      return x === y ? 0 : x - y;
    });
  }, [tiles, month, order, rates]);

  const sortable = groupTrips(tiles).length >= MIN_TO_SORT;

  return (
    <section aria-labelledby={`${id}-title`} className="mt-12">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h2 id={`${id}-title`} className="text-[1.375rem] font-extrabold tracking-[-0.02em]">
          Their trips
        </h2>
        {sortable && (
          <div className="flex w-full gap-3 sm:w-auto">
            {months.length > 1 && (
              <Select label="Month" value={month} onChange={setMonth} options={[["", "Any month"], ...months.map((m) => [m, monthName(m)] as const)]} />
            )}
            <Select
              label="Sort by"
              value={order}
              onChange={(v) => setOrder(v as typeof order)}
              options={[
                ["soonest", "Soonest date"],
                ["price", "Lowest price"],
              ]}
            />
          </div>
        )}
      </div>
      <p role="status" className="sr-only">
        {trips.length} {trips.length === 1 ? "trip" : "trips"}
      </p>
      <ul className={`mt-6 ${TILE_GRID}`}>
        {trips.map((t) => (
          <li key={t.programSlug}>
            <TripCard trip={t} sport={t.sports[0] as Sport} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// looks like the menus above the results on /trips
function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: (readonly [string, string])[] }) {
  return (
    <label className="relative block min-w-0 flex-1 sm:flex-none">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`w-full cursor-pointer appearance-none truncate py-1.5 pr-9 pl-4 text-[0.9375rem] sm:w-auto ${PILL}`}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 12 12" className="pointer-events-none absolute top-1/2 right-3.5 size-3 -translate-y-1/2" aria-hidden="true">
        <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </label>
  );
}
