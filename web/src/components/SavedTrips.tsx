"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { H1 } from "@/components/Browse";
import { TILE_GRID, TripCard } from "@/components/Cards";
import { HeartIcon } from "@/components/icons";
import { savedTrips, useShortlist } from "@/lib/shortlist";
import type { Sport, Trip } from "@/lib/sports";
import { BTN_OUTLINE, BTN_PRIMARY } from "@/lib/ui";

// The saved trips as the usual cards, last saved first. The browser knows which ones; their details
// come from /api/trips, so prices and dates are today's.
export function SavedTrips() {
  const slugs = useShortlist(savedTrips);
  // what's been looked up so far: null for a trip that's no longer listed
  const [known, setKnown] = useState<Record<string, Trip | null>>({});
  const [failed, setFailed] = useState(false);

  const missing = slugs?.filter((slug) => !(slug in known)) ?? [];
  const query = new URLSearchParams(missing.map((slug) => ["t", slug])).toString();

  useEffect(() => {
    if (!query || failed) return;
    const controller = new AbortController();
    fetch(`/api/trips?${query}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`${res.status}`);
        const trips: Trip[] = await res.json();
        const asked = new URLSearchParams(query).getAll("t");
        setKnown((now) => ({ ...now, ...Object.fromEntries(asked.map((slug) => [slug, trips.find((t) => t.programSlug === slug) ?? null])) }));
      })
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [query, failed]);

  const newestFirst = [...(slugs ?? [])].reverse();
  const trips = newestFirst.flatMap((slug) => known[slug] ?? []);
  const gone = newestFirst.filter((slug) => known[slug] === null);

  return (
    <>
      <h1 className={`mt-6 ${H1}`}>
        {slugs?.length ? `${slugs.length} saved ${slugs.length === 1 ? "trip" : "trips"}` : "Saved trips"}
      </h1>
      {slugs && slugs.length > 0 && <p className="mt-3 text-ink-soft">Kept in this browser, so they won&apos;t show on your other devices.</p>}

      {slugs?.length === 0 && (
        <section className="mt-8 rounded-3xl bg-mist p-6 sm:p-10">
          <HeartIcon className="size-9" accent="var(--color-ball)" />
          <p className="mt-4 max-w-[36ch] text-[1.25rem] font-extrabold text-balance">Nothing saved yet. Tap the heart on any trip to keep it here.</p>
          <Link href="/trips" className={`mt-6 h-12 px-6 ${BTN_PRIMARY}`}>
            Browse trips
          </Link>
        </section>
      )}

      {gone.length > 0 && (
        <p className="mt-5 flex flex-wrap items-center gap-3 text-[0.9375rem]">
          {gone.length === 1 ? "1 of them is" : `${gone.length} of them are`} no longer listed.
          <button type="button" onClick={() => savedTrips.set(savedTrips.get().filter((slug) => !gone.includes(slug)))} className={`px-3.5 py-1.5 text-[0.875rem] ${BTN_OUTLINE}`}>
            Remove {gone.length === 1 ? "it" : "them"}
          </button>
        </p>
      )}

      {failed && missing.length > 0 ? (
        <div role="alert" className="mt-8">
          <p>We couldn&apos;t load your saved trips. They&apos;re still saved.</p>
          <button type="button" onClick={() => setFailed(false)} className={`mt-4 px-5 py-2.5 text-[0.9375rem] ${BTN_OUTLINE}`}>
            Try again
          </button>
        </div>
      ) : (
        (trips.length > 0 || missing.length > 0) && (
          <ul className={`mt-8 ${TILE_GRID}`} aria-busy={missing.length > 0}>
            {/* a blank card for each one on its way, so the page doesn't jump */}
            {missing.map((slug) => (
              <li key={slug} aria-hidden="true">
                <div className="aspect-[20/19] animate-pulse rounded-2xl bg-mist motion-reduce:animate-none" />
                <div className="mt-3 h-[6.5rem]" />
              </li>
            ))}
            {trips.map((trip) => (
              <li key={trip.programSlug}>
                <TripCard trip={trip} sport={(trip.sports[0] ?? "tennis") as Sport} />
              </li>
            ))}
          </ul>
        )
      )}
    </>
  );
}
