import Link from "next/link";
import { CalendarIcon, ExternalIcon, MoonIcon, StoreIcon } from "@/components/icons";
import { DatePicker } from "@/components/DatePicker";
import { OperatorMark } from "@/components/OperatorMark";
import { ListedPrice, Money } from "@/components/Currency";
import { PRICE_UNIT_NAMES, SESSION_STATUS as STATUS, dateRange, hostOf, tripLength } from "@/lib/format";
import { BTN_PRIMARY, PILL } from "@/lib/ui";
import type { ProgramDetail } from "@/lib/sports";

type Session = ProgramDetail["sessions"][number] | null;
const SHOWN_DATES = 4;

// The button names the action; what it books (dates, operator) is in the summary above it.
function cta(session: Session) {
  if (!session) return "Ask about dates";
  if (session.status === "sold_out") return "See other dates";
  if (session.status === "waitlist") return "Join the waitlist";
  if (session.bookingUrl) return "Book these dates";
  return "Check availability";
}

const goHref = (program: ProgramDetail, session: Session) =>
  `/go/${program.slug}${session ? `?date=${session.start}` : ""}`;

// the selected date's price, in the operator's currency
function price(program: ProgramDetail, session: Session) {
  const amount = session?.price ?? program.priceMin;
  return amount != null && program.currency ? { amount, currency: program.currency } : null;
}

// The first few dates, plus the selected one when it's later than those, so the card always shows what's picked.
function shownDates(sessions: ProgramDetail["sessions"], selected: Session) {
  const first = sessions.slice(0, SHOWN_DATES);
  return !selected || first.some((s) => s.start === selected.start) ? first : [...first.slice(0, -1), selected];
}

function SummaryRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <span className="text-ink-soft">{icon}</span>
      {/* a long value (an operator's full name) wraps; the label never does */}
      <dt className="shrink-0 text-[0.9375rem] text-ink-soft">{label}</dt>
      <dd className="ml-auto min-w-0 pl-3 text-right text-[0.9375rem] font-semibold text-balance">{children}</dd>
    </div>
  );
}

export function BookingCard({ program, session }: { program: ProgramDetail; session: Session }) {
  const amount = price(program, session);
  const others = program.sessions.length;

  return (
    <div className="rounded-3xl p-6 shadow-card ring-1 ring-ink/5">
      {amount ? (
        <p>
          <span className="text-[1.75rem] font-black tracking-[-0.02em]">
            <Money {...amount} />
          </span>{" "}
          <span className="text-ink-soft">{program.priceUnit ? PRICE_UNIT_NAMES[program.priceUnit] : ""}</span>
        </p>
      ) : (
        <p className="text-[1.25rem] font-extrabold">Price on request</p>
      )}
      {amount && <ListedPrice {...amount} className="mt-1 text-[0.8125rem] text-ink-soft" />}

      {others > 0 ? (
        <div className="mt-5">
          <p className="text-[0.8125rem] font-extrabold">Choose dates</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {shownDates(program.sessions, session).map((s) => {
              const on = s.start === session?.start;
              return (
                <li key={s.start}>
                  <Link
                    href={`?date=${s.start}`}
                    scroll={false}
                    aria-current={on ? "true" : undefined}
                    title={STATUS[s.status].label}
                    className={`px-3.5 py-1.5 text-[0.9375rem] ${PILL} ${s.status === "sold_out" ? "text-ink-soft" : ""}`}
                  >
                    {/* the same dots as the date list beside the card; the sold-out grey needs lightening on a selected (ink) pill */}
                    <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${on && s.status === "sold_out" ? "bg-white/50" : STATUS[s.status].dot}`} />
                    <span className={s.status === "sold_out" ? "line-through decoration-1" : ""}>
                      {dateRange({ start: s.start, end: s.end, scheduleNotes: null })}
                    </span>
                    <span className="sr-only">, {STATUS[s.status].label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {others > SHOWN_DATES && (
            <div className="mt-3">
              <DatePicker dates={program.sessions} selected={session?.start} title={program.title}>
                All {others} dates
              </DatePicker>
            </div>
          )}
        </div>
      ) : (
        <p className="mt-4 text-[0.9375rem] text-ink-soft">{program.scheduleNotes ?? "Dates on request."}</p>
      )}

      {/* what the button books, like the summary before a checkout */}
      <dl aria-label="Your trip" className="mt-5 divide-y divide-rule border-y border-rule">
        {session && (
          <>
            <SummaryRow icon={<CalendarIcon />} label="Dates">
              {dateRange({ start: session.start, end: session.end, scheduleNotes: null })}
            </SummaryRow>
            <SummaryRow icon={<MoonIcon />} label="Length">
              {tripLength(program.accommodation, session)}
            </SummaryRow>
            <SummaryRow icon={<span className={`m-[5px] block size-2.5 rounded-full ${STATUS[session.status].dot}`} />} label="Availability">
              {STATUS[session.status].label}
            </SummaryRow>
          </>
        )}
        <SummaryRow icon={<StoreIcon />} label="Book with">
          {/* a marketplace takes the booking for the operator, so say both */}
          <span className="flex items-center justify-end gap-2.5">
            <OperatorMark slug={program.operatorSlug} name={program.organizer} size={24} />
            {program.soldThrough ? `${program.soldThrough}, for ${program.organizer}` : program.organizer}
          </span>
        </SummaryRow>
      </dl>

      <a href={goHref(program, session)} rel="nofollow" className={`mt-5 flex min-h-14 w-full px-6 py-3 text-[1.0625rem] ${BTN_PRIMARY}`}>
        {cta(session)}
        <ExternalIcon className="size-[18px]" />
      </a>
      <p className="mt-3 text-center text-[0.8125rem] text-ink-soft">
        You&apos;ll book and pay on {hostOf(session?.bookingUrl ?? program.bookingUrl)}.
      </p>
    </div>
  );
}

export function MobileBookingBar({ program, session }: { program: ProgramDetail; session: Session }) {
  const amount = price(program, session);
  return (
    <div data-booking-bar className="fixed inset-x-0 bottom-0 z-20 flex items-center gap-4 border-t border-rule bg-white px-4 py-3 lg:hidden">
      <div className="min-w-0 flex-1">
        <p className="truncate font-extrabold">{amount ? <Money {...amount} /> : "Price on request"}</p>
        <a href="#dates" className="flex items-center gap-1 text-[0.875rem] text-ink-soft transition-colors hover:text-ink">
          <span className="truncate">{session ? dateRange({ start: session.start, end: session.end, scheduleNotes: null }) : "Dates on request"}</span>
          <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3.5 6 4.5 4.5L12.5 6" />
          </svg>
        </a>
      </div>
      <a
        href={goHref(program, session)}
        rel="nofollow"
        className={`shrink-0 px-5 py-3 text-[0.9375rem] ${BTN_PRIMARY}`}
      >
        {cta(session)}
      </a>
    </div>
  );
}
