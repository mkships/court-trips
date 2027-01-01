import type { Metadata } from "next";
import Link from "next/link";
import { CONTAINER, H1 } from "@/components/Browse";
import { Illustration } from "@/components/Illustration";
import { JsonLd } from "@/components/JsonLd";
import { Crumbs } from "@/components/Landing";
import { BookDirectIcon, CheckIcon, CompareIcon, CrossIcon, FindIcon, PeopleIcon, TicketIcon } from "@/components/icons";
import { getHomeData, getOperators } from "@/lib/db";
import { breadcrumbs, organization } from "@/lib/jsonld";
import { SPORTS, SPORT_NAMES } from "@/lib/sports";
import { groupTrips } from "@/lib/tiles";
import { BTN_OUTLINE, LINK } from "@/lib/ui";

export const metadata: Metadata = {
  title: "About Court Trips: how listings are chosen",
  description:
    "Court Trips is an independent guide to coached tennis, pickleball and padel trips for adults. How trips are chosen and checked, with no commission.",
  alternates: { canonical: "/about" },
};

export const revalidate = 3600;

const CRUMBS = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
];

const STEPS = [
  { icon: FindIcon, title: "Find a trip", text: "Search by sport, country, month and level, or browse by destination." },
  { icon: CompareIcon, title: "Compare", text: "See dates, prices, levels and operators side by side." },
  { icon: BookDirectIcon, title: "Book direct", text: "We send you to the operator's own page. You book and pay there." },
];

const LISTED = [
  "Coached camps, clinics and getaways for adults",
  "Family trips where the adults are coached too",
  "Upcoming dates, and yearly trips whose next dates are still to come",
  "Trips where we know who runs them",
];
const NOT_LISTED = ["Junior-only camps", "Single lessons, memberships and open play", "Weekly club sessions", "Trips whose dates have all passed"];

const PROMISES = [
  { icon: TicketIcon, title: "No fees, no commission", text: "Players pay us nothing, operators list for free, and we take no cut of a booking." },
  { icon: CheckIcon, title: "The operator's own details", text: "Prices, dates and levels come from the operator's page. If it doesn't say, we leave it out rather than guess." },
  { icon: PeopleIcon, title: "We read every trip", text: "We check each one against the operator's page before it goes live." },
  { icon: CompareIcon, title: "Dated checks", text: "Trip pages show the day we last checked them. Prices can change, so confirm with the operator before you book." },
];

const H2 = "text-[1.625rem] leading-tight font-black tracking-[-0.03em] text-balance sm:text-[2rem]";

export default async function AboutPage() {
  const [{ listings }, operators] = await Promise.all([getHomeData(), getOperators()]);
  const facts = [
    [groupTrips(listings).length, "trips"],
    [new Set(listings.map((l) => l.country).filter(Boolean)).size, "countries"],
    [operators.length, "operators"],
  ];

  return (
    <main className={CONTAINER}>
      <JsonLd data={[breadcrumbs(CRUMBS), organization()]} />
      <Crumbs crumbs={CRUMBS} />

      <div className="mt-5 grid items-center gap-8 rounded-3xl bg-warm px-6 py-9 sm:px-10 sm:py-12 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <h1 className={`max-w-[18ch] ${H1} xl:text-[4.5rem]`}>For people who travel to play</h1>
          <p className="mt-5 max-w-[52ch] text-[1.0625rem] leading-relaxed text-pretty text-ink-soft xl:mt-6 xl:text-[1.25rem]">
            Court Trips helps you find coached tennis, pickleball and padel trips, and book direct with the people who
            run them.
          </p>
          <dl className="mt-7 flex flex-wrap gap-x-10 xl:mt-9 xl:gap-x-14 gap-y-4">
            {facts.map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-[0.9375rem] text-ink-soft">{label}</dt>
                <dd className="text-[2rem] leading-none font-black tracking-[-0.03em] tabular-nums xl:text-[2.5rem]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Illustration eager className="mx-auto h-auto w-[220px] md:w-[320px] xl:w-[440px]" />
      </div>

      <section aria-labelledby="how" className="mt-16">
        <h2 id="how" className={H2}>
          How it works
        </h2>
        <ol className="mt-7 grid gap-x-10 gap-y-8 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="border-t-2 border-ink pt-5">
              <Icon className="size-9" />
              <h3 className="mt-4 text-[1.125rem] font-extrabold tracking-[-0.01em]">{title}</h3>
              <p className="mt-1.5 max-w-[42ch] leading-relaxed text-ink-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="chosen" className="mt-16">
        <h2 id="chosen" className={H2}>
          How trips are chosen
        </h2>
        <p className="mt-3 max-w-[62ch] text-[1.0625rem] leading-relaxed text-ink-soft">
          We find trips on operators&apos; own websites, and operators send us theirs. The same rules apply to both.
        </p>
        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <Rules title="What we list" items={LISTED} icon={CheckIcon} />
          <Rules title="What we leave out" items={NOT_LISTED} icon={CrossIcon} />
        </div>
      </section>

      <section aria-labelledby="promises" className="mt-16 rounded-3xl bg-mist px-6 py-9 sm:px-10 sm:py-12">
        <h2 id="promises" className={H2}>
          What you can count on
        </h2>
        <ul className="mt-7 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon className="size-8" />
              <h3 className="mt-4 text-[1.125rem] font-extrabold tracking-[-0.01em]">{title}</h3>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-soft">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="start" className="mt-16 flex flex-col gap-x-12 gap-y-6 border-t border-rule pt-10 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="start" className={H2}>
            Where will you play next?
          </h2>
          <p className="mt-3 max-w-[56ch] leading-relaxed text-ink-soft">
            Run a trip yourself?{" "}
            <Link href="/list-your-program" className={`text-ink ${LINK}`}>
              Add it, correct it or have it removed
            </Link>
            .
          </p>
        </div>
        <ul className="flex flex-wrap gap-3">
          {SPORTS.map((sport) => (
            <li key={sport}>
              <Link href={`/${sport}`} className={`h-12 px-6 ${BTN_OUTLINE}`}>
                {SPORT_NAMES[sport]} trips
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Rules({ title, items, icon: Icon }: { title: string; items: string[]; icon: (props: { className?: string }) => React.ReactNode }) {
  return (
    <div className="rounded-3xl px-6 py-7 ring-1 ring-rule sm:px-8">
      <h3 className="text-[1.125rem] font-extrabold tracking-[-0.01em]">{title}</h3>
      <ul className="mt-4 space-y-3.5">
        {items.map((item) => (
          <li key={item} className="flex gap-3">
            <Icon className="size-6" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
