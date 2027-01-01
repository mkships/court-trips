import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { BTN_OUTLINE } from "@/lib/ui";

// A link that stands on its own: an outlined pill as wide as its label. Each carries one cue for what it does:
// - an arrow, when it opens another page (show all, list them free); it points down for a place on the same page
// - an icon in front, when it starts something other than reading a page (search, filter, write to us)
// Dots are kept for a state, such as a date's availability. `ask` is a quiet lead-in inside the pill ("Run trips
// yourself?"). As tall as the carousel's round arrows, so the two line up. `dark` is for court-coloured panels.
type Props = {
  href: string;
  children: ReactNode;
  ask?: string;
  icon?: ComponentType<{ className?: string; accent?: string }>;
  dark?: boolean;
  /** read out instead of the text, where several pills on a page say the same thing */
  label?: string;
  className?: string;
};

const DARK =
  "inline-flex items-center justify-center gap-2 rounded-full border border-white/35 font-semibold text-white transition-colors hover:border-white hover:bg-white/10";

// The arrow alone, for a pill drawn inside a larger link; that link is the `group/pill`.
export function PillArrow({ down = false }: { down?: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`size-3.5 shrink-0 transition-transform motion-reduce:transition-none ${down ? "rotate-90 group-hover/pill:translate-y-0.5" : "group-hover/pill:translate-x-0.5"}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />
    </svg>
  );
}

export function PillLink({ href, children, ask, icon: Cue, dark = false, label, className = "" }: Props) {
  const onPage = href.startsWith("#"); // its arrow points down the page
  const inside = (
    <>
      {Cue && <Cue className="size-[1.125rem]" accent="var(--color-ball)" />}
      <span>
        {ask && <span className={`font-normal ${dark ? "text-white/75" : "text-ink-soft"}`}>{ask} </span>}
        {children}
      </span>
      {!Cue && <PillArrow down={onPage} />}
    </>
  );
  const style = `group/pill min-h-10 px-4 py-2 text-left text-[0.9375rem] leading-tight ${dark ? DARK : `text-ink ${BTN_OUTLINE}`} ${className}`;
  // an email or a place on this page isn't a route
  return onPage || href.startsWith("mailto:") ? (
    <a href={href} className={style} aria-label={label}>
      {inside}
    </a>
  ) : (
    <Link href={href} className={style} aria-label={label}>
      {inside}
    </Link>
  );
}
