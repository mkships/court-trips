"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type MarqueeLogo = { slug: string; name: string; file: string; width: number; height: number };

// every logo covers about the same area, so a long wordmark and a round badge look equally big
const AREA = 4200;
const TALLEST = 54;
// how long one logo takes to pass, so the speed is the same however many there are
const SECONDS_EACH = 3.5;

// The operators' logos in white, moving slowly along the footer; each opens the operator's page. It holds still
// while pointed at or tabbed into, or for good with the button. With reduced motion it's a row to swipe.
export function OperatorMarquee({ logos }: { logos: MarqueeLogo[] }) {
  const [paused, setPaused] = useState(false);
  // the files are fetched together as the footer comes near: left to load one by one, each logo would
  // slide into view blank and then pop in
  const [near, setNear] = useState(false);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "800px" });
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <section ref={section} aria-labelledby="operator-logos-heading" className="pb-12">
      <div className="flex items-center justify-between gap-4">
        <h2 id="operator-logos-heading" className="text-[0.8125rem] font-extrabold text-ball">
          The academies and coaches behind our trips
        </h2>
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? "Play the moving logos" : "Pause the moving logos"}
          className="grid size-8 shrink-0 place-items-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white motion-reduce:hidden"
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {paused ? <path d="M5.5 3.2v9.6L12.5 8 5.5 3.2Z" fill="currentColor" /> : <path d="M5.5 3.5v9M10.5 3.5v9" />}
          </svg>
        </button>
      </div>
      <div className="mt-5 overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] [scrollbar-width:none] motion-reduce:overflow-x-auto motion-reduce:[mask-image:none]">
        <div
          className="flex w-max [animation:logos-along_linear_infinite] hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] motion-reduce:animate-none"
          style={{ animationDuration: `${logos.length * SECONDS_EACH}s`, animationPlayState: paused ? "paused" : undefined }}
        >
          <Row logos={logos} near={near} />
          {/* the same row again, so the first logo follows the last without a gap */}
          <Row logos={logos} near={near} copy />
        </div>
      </div>
    </section>
  );
}

function Row({ logos, near, copy = false }: { logos: MarqueeLogo[]; near: boolean; copy?: boolean }) {
  return (
    <ul aria-hidden={copy || undefined} className={`flex shrink-0 items-center gap-12 pr-12 sm:gap-16 sm:pr-16 ${copy ? "motion-reduce:hidden" : ""}`}>
      {logos.map((l) => {
        const ratio = l.width / l.height;
        const height = Math.min(TALLEST, Math.round(Math.sqrt(AREA / ratio)));
        return (
          <li key={l.slug} className="shrink-0">
            <Link href={`/operators/${l.slug}`} tabIndex={copy ? -1 : undefined} prefetch={false} title={l.name} className="block rounded-md py-2 opacity-70 transition-opacity hover:opacity-100 focus-visible:opacity-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.file} alt={copy ? "" : l.name} width={Math.round(height * ratio)} height={height} loading={near ? "eager" : "lazy"} className="block max-w-none" style={{ height, width: Math.round(height * ratio) }} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
