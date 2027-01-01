"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { HeartIcon } from "@/components/icons";
import { MAX_COMPARE, compareHref } from "@/lib/compare";
import { comparedTrips, savedTrips, useShortlist } from "@/lib/shortlist";
import { BTN_GHOST, BTN_OUTLINE, BTN_PRIMARY } from "@/lib/ui";

// Saving trips and picking trips to compare (src/lib/shortlist.ts): the controls on cards and trip
// pages, the header's link to the saved ones, and the tray that leads to the comparison.

type TripRef = { slug: string; title: string; className?: string };

const HEART = "var(--color-alert)";

function useSaved(slug: string) {
  return { saved: useShortlist(savedTrips)?.includes(slug) ?? false, toggle: () => savedTrips.toggle(slug) };
}

// Set when someone picks one trip too many; the tray says so until the selection next changes.
let full = false;
const fullListeners = new Set<() => void>();
const setFull = (value: boolean) => {
  full = value;
  fullListeners.forEach((listener) => listener());
};
const subscribeFull = (listener: () => void) => {
  fullListeners.add(listener);
  return () => void fullListeners.delete(listener);
};

function useCompared(slug: string) {
  return {
    compared: useShortlist(comparedTrips)?.includes(slug) ?? false,
    toggle: () => setFull(!comparedTrips.toggle(slug)),
  };
}

// On a card's photo
export function SaveHeart({ slug, title, className = "" }: TripRef) {
  const { saved, toggle } = useSaved(slug);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${title}`}
      title={saved ? "Saved" : "Save"}
      onClick={toggle}
      className={`grid size-10 place-items-center rounded-full bg-white transition-colors hover:bg-mist active:bg-rule ${className}`}
    >
      <HeartIcon className={`size-[22px] ${saved ? "text-alert" : ""}`} accent={saved ? HEART : undefined} />
    </button>
  );
}

// On a card's price line
export function CompareBox({ slug, title, className = "" }: TripRef) {
  const { compared, toggle } = useCompared(slug);
  return (
    <label className={`flex items-center gap-1.5 pt-2 pl-2 text-[0.875rem] text-ink-soft transition-colors hover:text-ink has-checked:text-ink ${className}`}>
      <input type="checkbox" checked={compared} onChange={toggle} aria-label={`Compare ${title}`} className="size-4 accent-ink" />
      Compare
    </label>
  );
}

// On a trip's own page, under its facts
export function TripActions({ slug, title, className = "" }: TripRef) {
  const { saved, toggle: save } = useSaved(slug);
  const { compared, toggle: compare } = useCompared(slug);
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      <button type="button" aria-pressed={saved} aria-label={`Save ${title}`} onClick={save} className={`px-4 py-2 text-[0.9375rem] ${BTN_OUTLINE}`}>
        <HeartIcon className={`size-5 ${saved ? "text-alert" : ""}`} accent={saved ? HEART : undefined} />
        {saved ? "Saved" : "Save"}
      </button>
      <label className={`px-4 py-2 text-[0.9375rem] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${BTN_OUTLINE}`}>
        <input type="checkbox" checked={compared} onChange={compare} aria-label={`Compare ${title}`} className="size-4 accent-ink focus-visible:outline-none" />
        Compare
      </label>
    </div>
  );
}

// In the header, with how many are saved
export function SavedLink() {
  const count = useShortlist(savedTrips)?.length ?? 0;
  const path = usePathname();
  return (
    <Link
      href="/saved"
      aria-label={count ? `Saved trips (${count})` : "Saved trips"}
      aria-current={path === "/saved" ? "page" : undefined}
      title="Saved trips"
      className={`h-10 min-w-10 gap-1.5 px-2.5 text-[0.9375rem] tabular-nums aria-[current=page]:border-ink ${BTN_OUTLINE}`}
    >
      <HeartIcon className={`size-5 ${count ? "text-alert" : ""}`} accent={count ? HEART : undefined} />
      {/* the smallest phones only have room for the heart, which fills in */}
      {count > 0 && <span className="max-[359px]:hidden">{count}</span>}
    </Link>
  );
}

// At the foot of the window once a trip is picked. Not on the comparison itself.
export function CompareTray() {
  const slugs = useShortlist(comparedTrips) ?? [];
  const tooMany = useSyncExternalStore(subscribeFull, () => full, () => false);
  const path = usePathname();
  const shown = slugs.length > 0 && path !== "/compare";
  // read out after the tray appears, as a live region must be there before its text
  const [message, setMessage] = useState("");
  const text = tooMany
    ? `${MAX_COMPARE} trips is the most. Remove one to add another.`
    : `${slugs.length} ${slugs.length === 1 ? "trip" : "trips"} to compare`;
  useEffect(() => setMessage(shown ? text : ""), [shown, text]);

  const clear = () => {
    setFull(false);
    comparedTrips.set([]);
  };

  return (
    <>
      <p role="status" className="sr-only">
        {message}
      </p>
      {shown && (
        <>
          {/* keeps the tray off the footer's last line */}
          <div aria-hidden="true" className="h-20 bg-ink" />
          {/* above a trip page's booking bar on phones */}
          <div
            role="region"
            aria-label="Trips to compare"
            className="fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-[460px] items-center gap-2 rounded-3xl bg-white py-2.5 pr-2.5 pl-5 shadow-pop ring-1 ring-ink/10 max-lg:[body:has([data-booking-bar])_&]:bottom-[5.5rem]"
          >
            <p className="min-w-0 flex-1 text-[0.9375rem] leading-snug font-semibold">{text}</p>
            <button type="button" onClick={clear} className={`shrink-0 px-3 py-2 text-[0.9375rem] ${BTN_GHOST}`}>
              Clear
            </button>
            <Link href={compareHref(slugs)} className={`shrink-0 px-5 py-2.5 text-[0.9375rem] ${BTN_PRIMARY}`}>
              Compare
            </Link>
          </div>
        </>
      )}
    </>
  );
}
