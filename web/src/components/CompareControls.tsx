"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CompareIcon } from "@/components/icons";
import { MAX_COMPARE, compareHref } from "@/lib/compare";
import { comparedTrips, useShortlist } from "@/lib/shortlist";
import { BTN_OUTLINE, BTN_PRIMARY } from "@/lib/ui";

// /compare without any trips in its address: on to the visitor's own pick if there is one, else how to
// make one. `asked` is for a link whose trips have all gone: that stays put and says so.
export function CompareStart({ asked }: { asked: boolean }) {
  const slugs = useShortlist(comparedTrips);
  const router = useRouter();
  const own = !asked && slugs?.length ? compareHref(slugs) : null;
  useEffect(() => {
    if (own) router.replace(own);
  }, [own, router]);

  if (own || !slugs) return null;
  return (
    <section className="mt-8 rounded-3xl bg-mist p-6 sm:p-10">
      <CompareIcon className="size-9" />
      <p className="mt-4 max-w-[40ch] text-[1.25rem] font-extrabold text-balance">
        Nothing to compare yet. Tick Compare on up to {MAX_COMPARE} trips to see them side by side.
      </p>
      <Link href="/trips" className={`mt-6 h-12 px-6 ${BTN_PRIMARY}`}>
        Browse trips
      </Link>
    </section>
  );
}

// On a trip's photo in the comparison. Takes it out of the address, and out of the visitor's own pick
// if it's in there (a shared link's trips may not be).
export function RemoveFromCompare({ slug, title, slugs }: { slug: string; title: string; slugs: string[] }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label={`Remove ${title}`}
      title="Remove"
      onClick={() => {
        comparedTrips.remove(slug);
        router.replace(compareHref(slugs.filter((s) => s !== slug)), { scroll: false });
      }}
      className="absolute top-2 right-2 grid size-10 place-items-center rounded-full bg-white transition-colors hover:bg-mist active:bg-rule"
    >
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
        <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </button>
  );
}

// Back to the trips to pick another. The comparison on screen becomes the visitor's own pick, so one
// that came from a shared link is added to rather than started over.
export function AddMore({ slugs }: { slugs: string[] }) {
  return (
    <Link href="/trips" onClick={() => comparedTrips.set(slugs)} className={`px-4 py-2 text-[0.9375rem] ${BTN_OUTLINE}`}>
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
        <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      Add a trip
    </Link>
  );
}

// A trip that's no longer listed has no card left to untick, so it's dropped from the visitor's pick
// here instead of holding one of the places.
export function ForgetUnlisted({ slugs }: { slugs: string[] }) {
  useEffect(() => {
    const mine = comparedTrips.get();
    if (slugs.some((slug) => mine.includes(slug))) comparedTrips.set(mine.filter((slug) => !slugs.includes(slug)));
  }, [slugs]);
  return null;
}
