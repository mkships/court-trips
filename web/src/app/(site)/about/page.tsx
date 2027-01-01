import type { Metadata } from "next";
import Link from "next/link";
import { CONTAINER, H1 } from "@/components/Browse";
import { JsonLd } from "@/components/JsonLd";
import { Crumbs } from "@/components/Landing";
import { getHomeData, getOperators } from "@/lib/db";
import { breadcrumbs, organization } from "@/lib/jsonld";
import { groupTrips } from "@/lib/tiles";
import { LINK } from "@/lib/ui";

export const metadata: Metadata = {
  title: "About Court Trips: how listings are chosen",
  description:
    "Court Trips is an independent directory of coached tennis, pickleball and padel trips for adults. How trips are chosen and checked, with no commission.",
  alternates: { canonical: "/about" },
};

export const revalidate = 3600;

const CRUMBS = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
];

const LISTED = [
  "Coached camps, clinics and getaways for adults. Family trips count when adults are coached too",
  "Trips with upcoming dates, and yearly ones whose next dates are still to come",
  "Trips where we know who runs them, with a page where you can book or enquire",
];
const NOT_LISTED = [
  "Junior-only camps",
  "Single lessons, memberships, open play and weekly club sessions",
  "Trips whose dates have all passed",
];

export default async function AboutPage() {
  const [{ listings }, operators] = await Promise.all([getHomeData(), getOperators()]);
  const trips = groupTrips(listings).length;
  const countries = new Set(listings.map((l) => l.country).filter(Boolean)).size;

  return (
    <main className={CONTAINER}>
      <JsonLd data={[breadcrumbs(CRUMBS), organization()]} />
      <Crumbs crumbs={CRUMBS} />
      <h1 className={`mt-4 ${H1}`}>About Court Trips</h1>
      <p className="mt-5 max-w-[65ch] text-[1.0625rem] leading-relaxed">
        Court Trips is an independent directory of coached tennis, pickleball and padel trips for adults. It lists {trips} trips in {countries}{" "}
        countries, run by {operators.length} operators: academies, coaches, resorts and tour companies. You compare them here, then book directly with
        the operator who runs the trip.
      </p>

      <Section title="How trips are chosen">
        <p>
          We find trips on operators&apos; own websites, and operators can{" "}
          <Link href="/list-your-program" className={LINK}>
            send us theirs
          </Link>
          . A person reads every listing against the operator&apos;s page before it goes live.
        </p>
        <div className="mt-6 grid gap-x-12 gap-y-8 sm:grid-cols-2">
          <List title="What we list" items={LISTED} />
          <List title="What we leave out" items={NOT_LISTED} />
        </div>
      </Section>

      <Section title="No fees and no commission">
        <p>
          Court Trips takes no bookings or payments. You book and pay on the operator&apos;s own page, at the operator&apos;s price. We charge players
          nothing, listing is free for operators, and we take no commission on a booking.
        </p>
      </Section>

      <Section title="Where prices and dates come from">
        <p>
          Prices, dates, levels and what&apos;s included come from the operator&apos;s own page. When a page doesn&apos;t say, we leave the detail out
          rather than guess. Trip pages show the day we last checked them. Operators can change a price or a date at any time, so confirm both with them
          before you book.
        </p>
      </Section>

      <Section title="Something wrong or missing?">
        <p>
          If you run a trip, use the{" "}
          <Link href="/list-your-program" className={LINK}>
            listing form
          </Link>{" "}
          to add it, correct it or have it removed.{" "}
          <Link href="/for-operators" className={LINK}>
            How listing works
          </Link>
        </p>
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12 max-w-[820px]">
      <h2 className="text-[1.375rem] font-extrabold tracking-[-0.02em]">{title}</h2>
      <div className="mt-4 text-[1.0625rem] leading-relaxed [&>p]:max-w-[65ch]">{children}</div>
    </section>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-[1.0625rem] font-extrabold tracking-[-0.01em]">{title}</h3>
      <ul className="mt-3 space-y-2.5 text-[1rem]">
        {items.map((item) => (
          <li key={item} className="flex gap-3">
            <span aria-hidden="true" className="mt-[0.6em] size-2 shrink-0 rounded-full bg-ink" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
