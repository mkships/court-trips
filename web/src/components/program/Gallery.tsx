"use client";

import { PhotosIcon } from "@/components/icons";
import { SafeImage } from "@/components/SafeImage";
import { useRef, useState } from "react";
import { Court } from "@/components/Court";
import { SPORT_NAMES, type Sport } from "@/lib/sports";
import { DIMENSIONS, SURFACES } from "@/lib/surfaces";
import { BTN_OUTLINE } from "@/lib/ui";

// Desktop: Airbnb-style mosaic, one large photo with up to four beside it.
// Phones: a swipeable strip of every photo. Both can open the full set.
// `alt` says what the photos are of; each after the first adds its number.
export function Gallery({ photos, sport, title, alt }: { photos: string[]; sport: Sport; title: string; alt: string }) {
  const viewer = useRef<HTMLDialogElement>(null);
  const [shown, setShown] = useState(0);

  if (photos.length === 0) {
    return (
      <figure
        className="mt-6 flex h-[260px] lg:mt-8 flex-col items-center justify-center rounded-3xl px-6 md:h-[400px]"
        style={{ backgroundColor: SURFACES[sport].surround }}
      >
        <Court sport={sport} className="h-[70%] w-full max-w-[640px]" />
        <figcaption className="mt-3 text-center text-[0.8125rem] text-white/85">
          No photos yet. Here&apos;s a {SPORT_NAMES[sport].toLowerCase()} court instead: {DIMENSIONS[sport]}.
        </figcaption>
      </figure>
    );
  }

  const altOf = (i: number) => (i === 0 ? alt : `${alt}, photo ${i + 1} of ${photos.length}`);
  const [main, ...rest] = photos;
  const side = rest.slice(0, rest.length >= 4 ? 4 : 2);
  const open = () => viewer.current?.showModal();

  return (
    <>
      {/* phones */}
      <div className="relative mt-6 -mx-4 md:hidden">
        <ul
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
          onScroll={(e) => setShown(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          aria-label={`${photos.length} photos`}
        >
          {photos.map((src, i) => (
            <li key={src} className="relative aspect-[4/3] w-full shrink-0 snap-center bg-rule">
              <SafeImage sport={sport} src={src} alt={altOf(i)} fill priority={i === 0} sizes="100vw" className="object-cover" />
            </li>
          ))}
        </ul>
        {photos.length > 1 && (
          <span className="absolute bottom-4 left-4 rounded-full bg-black/55 px-2.5 py-1 text-[0.8125rem] text-white tabular-nums">
            {shown + 1} / {photos.length}
          </span>
        )}
        {photos.length > 2 && (
          <button type="button" onClick={open} className={`absolute right-4 bottom-3 min-h-10 px-4 text-[0.875rem] shadow-sm ${BTN_OUTLINE}`}>
            <PhotosIcon className="size-[1.125rem]" />
            See all {photos.length} photos
          </button>
        )}
      </div>

      {/* tablets and up */}
      <div
        className={`relative mt-6 hidden h-[460px] lg:mt-8 gap-2 overflow-hidden rounded-3xl md:grid ${
          side.length === 0 ? "" : side.length === 1 ? "grid-cols-2" : "grid-cols-[3fr_2fr]"
        }`}
      >
        <Photo src={main} alt={altOf(0)} sport={sport} priority onClick={open} />
        {side.length > 0 && (
          <div className={`grid gap-2 ${side.length >= 4 ? "grid-cols-2 grid-rows-2" : "grid-rows-2"}`}>
            {side.map((src, i) => (
              <Photo key={src} src={src} alt={altOf(i + 1)} sport={sport} onClick={open} />
            ))}
          </div>
        )}
        {photos.length > 1 && (
          <button
            type="button"
            onClick={open}
            className={`absolute right-4 bottom-4 px-4 py-2 text-[0.9375rem] shadow-sm ${BTN_OUTLINE}`}
          >
            <PhotosIcon className="size-[1.125rem]" />
            See all {photos.length} photos
          </button>
        )}
      </div>

      <dialog
        ref={viewer}
        aria-label={`Photos of ${title}`}
        className="m-0 h-full max-h-none w-full max-w-none bg-paper p-0 backdrop:bg-black/40"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-rule bg-paper px-4 py-3 sm:px-8">
          <p className="font-semibold">{photos.length} photos</p>
          <button
            type="button"
            onClick={() => viewer.current?.close()}
            className={`px-4 py-2 text-[0.9375rem] ${BTN_OUTLINE}`}
          >
            Close
          </button>
        </div>
        <ul className="mx-auto grid max-w-[920px] gap-3 px-4 py-6 sm:px-8">
          {photos.map((src, i) => (
            <li key={src} className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-rule">
              <SafeImage sport={sport} src={src} alt={altOf(i)} fill sizes="(min-width: 920px) 920px, 100vw" className="object-cover" />
            </li>
          ))}
        </ul>
      </dialog>
    </>
  );
}

type PhotoProps = { src: string; alt: string; sport: Sport; priority?: boolean; onClick: () => void };

function Photo({ src, alt, sport, priority, onClick }: PhotoProps) {
  return (
    // the "See all photos" button is the keyboard route into the viewer; these are mouse shortcuts
    <button type="button" tabIndex={-1} onClick={onClick} className="relative min-h-0 cursor-zoom-in bg-rule" aria-hidden="true">
      <SafeImage sport={sport} src={src} alt={alt} fill priority={priority} sizes={priority ? "60vw" : "20vw"} className="object-cover transition-[filter] hover:brightness-90 motion-reduce:transition-none" />
    </button>
  );
}
