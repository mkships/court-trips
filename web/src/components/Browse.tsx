import Link from "next/link";
import { Court } from "@/components/Court";
import { CountryFlag } from "@/components/CountryFlag";
import { CourtTile } from "@/components/CourtTile";
import { parseMax, searchHref, type SearchKey, type SearchValues } from "@/lib/filters";
import { countryLabel } from "@/lib/country-info";
import { money } from "@/lib/format";
import { SPORTS, SPORT_NAMES, type Listing, type Mode, type Sport } from "@/lib/sports";
import { SURFACES } from "@/lib/surfaces";
import { programCount } from "@/lib/tiles";
import { BTN_GHOST, BTN_OUTLINE, PAGE, PILL } from "@/lib/ui";

// Shared pieces of the two listing pages (/trips and /resorts): sport pills, the removable
// filter chips, and what to show when nothing matches.

export const FORMAT_NOUNS: Record<string, [string, string]> = {
  camp: ["camp", "camps"],
  clinic: ["clinic", "clinics"],
  social_getaway: ["getaway", "getaways"],
};
export const SURFACE_NAMES: Record<string, string> = { Hard: "hard", Clay: "clay", Grass: "grass", "Artificial Turf": "artificial turf" };

export { inCountry } from "@/lib/country-info";

export const monthLabel = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
};

// Short labels for the removable filter chips.
export function chipLabel(key: SearchKey, value: string) {
  if (key === "month") return monthLabel(value);
  if (key === "format") return FORMAT_NOUNS[value]?.[0].replace(/^./, (c) => c.toUpperCase()) ?? value;
  if (key === "level") return value[0].toUpperCase() + value.slice(1);
  if (key === "courts") return `${SURFACE_NAMES[value] ?? value} courts`.replace(/^./, (c) => c.toUpperCase());
  const max = key === "max" ? parseMax(value) : null;
  if (max) return `Up to ${money(max.amount, max.currency)}`;
  return value;
}

// A typed place ("gree") that matches exactly one known country reads as that country.
export function resolveWhere(values: SearchValues, known: (string | null)[]) {
  if (!values.where) return;
  const typed = values.where.toLowerCase();
  const hits = [...new Set(known)].filter((c): c is string => !!c?.toLowerCase().includes(typed));
  if (hits.length === 1) values.where = hits[0];
}

type Common = { sport: Sport; mode: Mode; values: SearchValues };

// The sport pills sit in the page header's right-hand column and share its width from laptops up.
export const SPORT_NAV = "flex flex-wrap gap-2 lg:*:flex-1";

export function SportPills({ sport, mode, values }: Common) {
  return (
    // an operator often runs one sport only, so its filter isn't carried to the next
    <nav aria-label="Sport" className={SPORT_NAV}>
      {SPORTS.map((s) => (
        <Link key={s} href={searchHref(s, mode, values, "operator")} aria-current={s === sport ? "page" : undefined} className={`px-4 py-1.5 text-[0.9375rem] ${PILL}`}>
          <CourtTile sport={s} className="h-4 w-6 rounded-[3px]" />
          {SPORT_NAMES[s]}
        </Link>
      ))}
    </nav>
  );
}

// The countries with the most trips in `tiles`, each with its count and narrowing the search to it; the
// chosen one clears itself. The rest are under "Where". One row that scrolls on a phone.
const CHIP_COUNTRIES = 10;
export function CountryChips({ sport, values, tiles }: { sport: Sport; values: SearchValues; tiles: Listing[] }) {
  const all = [...new Set(tiles.map((t) => t.country).filter((c): c is string => !!c))]
    .map((country) => ({ country, count: programCount(tiles.filter((t) => t.country === country)) }))
    .sort((a, b) => b.count - a.count || a.country.localeCompare(b.country));
  const shown = all.filter((c, i) => i < CHIP_COUNTRIES || c.country === values.where);
  if (all.length < 2) return null;
  return (
    <nav aria-label="Countries" className="mt-5">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {shown.map(({ country, count }) => {
          const on = country === values.where;
          return (
            <li key={country} className="shrink-0">
              <Link
                href={on ? searchHref(sport, "programs", values, "where") : searchHref(sport, "programs", { ...values, where: country })}
                aria-current={on ? "true" : undefined}
                className={`group px-3.5 py-1.5 text-[0.9375rem] whitespace-nowrap ${PILL}`}
              >
                <CountryFlag country={country} className="h-4 w-6 rounded-[3px]" />
                {countryLabel(country)}
                <span className="font-normal text-ink-soft tabular-nums group-aria-[current]:text-white/80">{count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function FilterChips({ sport, mode, values, active }: Common & { active: [SearchKey, string][] }) {
  if (active.length === 0) return null;
  return (
    <ul className="mt-5 flex flex-wrap items-center gap-2" aria-label="Active filters">
      {active.map(([key, value]) => (
        <li key={key}>
          <Link
            href={searchHref(sport, mode, values, key)}
            aria-label={`Remove filter: ${chipLabel(key, value)}`}
            className="inline-flex items-center gap-2 rounded-full bg-mist py-1.5 pr-2.5 pl-3.5 text-[0.9375rem] font-semibold transition-colors hover:bg-rule"
          >
            {chipLabel(key, value)}
            <svg viewBox="0 0 12 12" className="size-2.5" aria-hidden="true">
              <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </Link>
        </li>
      ))}
      {active.length > 1 && (
        <li>
          <Link href={searchHref(sport, mode, {})} className={`px-3.5 py-1.5 text-[0.9375rem] ${BTN_GHOST}`}>
            Clear all
            <svg viewBox="0 0 12 12" className="size-2.5" aria-hidden="true">
              <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </Link>
        </li>
      )}
    </ul>
  );
}

export function Empty({ sport, mode, values, active }: Common & { active: [SearchKey, string][] }) {
  return (
    <section className="mt-8 grid items-center gap-8 rounded-3xl bg-mist p-6 sm:p-10 md:grid-cols-[1fr_280px]">
      <div>
        <p className="text-[1.25rem] font-extrabold">Nothing matches all of those filters.</p>
        {active.length > 0 ? (
          <>
            <p className="mt-2 max-w-[50ch] text-ink-soft">Remove one to see more:</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {active.map(([key, value]) => (
                <li key={key}>
                  <Link href={searchHref(sport, mode, values, key)} className={`px-4 py-2 text-[0.9375rem] ${BTN_OUTLINE}`}>
                    Without {key === "where" || key === "operator" ? value : key === "max" ? "a maximum price" : chipLabel(key, value).toLowerCase()}
                    <svg viewBox="0 0 12 12" className="size-2.5" aria-hidden="true">
                      <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-2 text-ink-soft">There are no {SPORT_NAMES[sport].toLowerCase()} listings yet. Try another sport.</p>
        )}
      </div>
      <div className="hidden rounded-2xl p-5 md:block" style={{ backgroundColor: SURFACES[sport].surround }}>
        <Court sport={sport} className="block aspect-[28/15] w-full" />
      </div>
    </section>
  );
}

// balanced lines on a phone; from laptops up a heading fills its column before it wraps
export const H1 = "text-[2.25rem] leading-[1] font-black tracking-[-0.035em] text-balance sm:text-[3rem] lg:text-pretty";
export const H1_RESULTS = "max-lg:mt-6 text-[1.875rem] leading-[1.1] font-extrabold tracking-[-0.025em] text-balance sm:text-[2.25rem] lg:text-pretty";
export const CONTAINER = PAGE;
