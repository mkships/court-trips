"use client";

import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { SESSION_STATUS as STATUS, monthName, shortRange } from "@/lib/format";
import type { ProgramDetail } from "@/lib/sports";
import { BTN_GHOST, BTN_OUTLINE, PILL } from "@/lib/ui";

type PickerDate = Pick<ProgramDetail["sessions"][number], "start" | "end" | "status">;

const GAP = 8; // between the button, the panel and the window's edge

// Every date of a trip, by month, in a panel that opens from its button: for trips with more dates than fit as pills.
// Phones get a sheet at the bottom of the screen. It's a native popover, so it sits above everything (a scrolling
// table can't clip it), and Escape or a click outside closes it.
export function DatePicker({
  dates,
  selected = null,
  path = "",
  title,
  className = `min-h-10 px-4 py-2 text-[0.9375rem] ${BTN_OUTLINE}`,
  children,
}: {
  dates: PickerDate[];
  selected?: string | null;
  // the trip's page when the picker is somewhere else; without it, a pick changes the date on this page
  path?: string;
  title: string;
  // the button's whole style; an outline button the size of a PillLink by default
  className?: string;
  children: React.ReactNode;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const place = () => {
      if (!button.current) return;
      if (window.matchMedia("(max-width: 639px)").matches) {
        el.style.left = el.style.top = "";
        return;
      }
      const at = button.current.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = el;
      const below = at.bottom + GAP;
      const above = at.top - GAP - height;
      // below the button, or above it when only that fits; failing both, as low as the window allows
      const top = below + height + GAP <= window.innerHeight ? below : above >= GAP ? above : Math.max(GAP, window.innerHeight - height - GAP);
      el.style.top = `${top}px`;
      el.style.left = `${Math.max(GAP, Math.min(at.left, document.documentElement.clientWidth - width - GAP))}px`;
    };
    const onToggle = (e: Event) => {
      const open = (e as ToggleEvent).newState === "open";
      const listen = open ? window.addEventListener : window.removeEventListener;
      listen("scroll", place, { passive: true, capture: true });
      listen("resize", place);
      if (!open) return;
      place();
      // start at the chosen date, scrolling only the panel's own list
      const list = el.querySelector<HTMLElement>("[data-dates]");
      const current = list?.querySelector<HTMLElement>("[aria-current]");
      if (list && current) list.scrollTop += current.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientHeight / 2;
    };
    el.addEventListener("toggle", onToggle);
    return () => {
      el.removeEventListener("toggle", onToggle);
      window.removeEventListener("scroll", place, { capture: true });
      window.removeEventListener("resize", place);
    };
  }, []);

  const months = [...new Set(dates.map((d) => d.start.slice(0, 7)))];
  const statuses = (Object.keys(STATUS) as PickerDate["status"][]).filter((status) => dates.some((d) => d.status === status));

  return (
    <>
      <button ref={button} type="button" popoverTarget={id} className={className}>
        {children}
        <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3.5 6 4.5 4.5L12.5 6" />
        </svg>
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={`Dates for ${title}`}
        className="fixed inset-auto bottom-0 left-0 m-0 max-h-[75dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-rule bg-paper p-0 text-left font-normal text-ink shadow-pop backdrop:bg-black/40 open:flex sm:bottom-auto sm:max-h-[min(440px,calc(100dvh-1rem))] sm:w-[360px] sm:rounded-3xl sm:backdrop:bg-transparent"
      >
        <div className="flex items-center justify-between gap-4 border-b border-rule py-2.5 pr-3 pl-5">
          <p className="font-extrabold">
            {dates.length} {dates.length === 1 ? "date" : "dates"}
          </p>
          <button type="button" popoverTarget={id} popoverTargetAction="hide" className={`px-3 py-1.5 text-[0.875rem] ${BTN_GHOST}`}>
            Close
          </button>
        </div>
        <div data-dates className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
          {months.map((month) => (
            <section key={month} aria-label={monthName(month)}>
              <h3 className="sticky top-0 bg-paper pt-4 pb-1.5 text-[0.8125rem] font-extrabold">{monthName(month)}</h3>
              {/* a hair of space, or the sticky month covers the pills' top border */}
              <ul className="grid grid-cols-2 gap-2 pt-0.5">
                {dates
                  .filter((d) => d.start.startsWith(month))
                  .map((d) => (
                    <li key={d.start}>
                      <DatePill date={d} on={d.start === selected} href={`${path}?date=${d.start}`} scroll={path !== ""} onClick={() => panel.current?.hidePopover()} />
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
        <ul aria-label="What the dots mean" className="flex flex-wrap gap-x-4 gap-y-1 border-t border-rule px-5 py-3 text-[0.8125rem] text-ink-soft">
          {statuses.map((status) => (
            <li key={status} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={`size-2 rounded-full ${STATUS[status].dot}`} />
              {STATUS[status].label}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function DatePill({ date, on, href, scroll, onClick }: { date: PickerDate; on: boolean; href: string; scroll: boolean; onClick: () => void }) {
  const soldOut = date.status === "sold_out";
  return (
    <Link
      href={href}
      scroll={scroll}
      prefetch={false}
      onClick={onClick}
      aria-current={on ? "true" : undefined}
      title={STATUS[date.status].label}
      className={`w-full px-3 py-1.5 text-[0.875rem] whitespace-nowrap ${PILL} ${soldOut ? "text-ink-soft" : ""}`}
    >
      {/* the sold-out grey needs lightening on a selected (ink) pill */}
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${on && soldOut ? "bg-white/50" : STATUS[date.status].dot}`} />
      <span className={soldOut ? "line-through decoration-1" : ""}>{shortRange(date)}</span>
      <span className="sr-only">, {STATUS[date.status].label}</span>
    </Link>
  );
}
