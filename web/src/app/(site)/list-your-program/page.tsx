import type { Metadata } from "next";
import { CONTAINER } from "@/components/Browse";
import { CheckIcon, HelpIcon } from "@/components/icons";
import { INTRO, PageHeader } from "@/components/PageHeader";
import { PillLink } from "@/components/PillLink";
import { ListingForm } from "@/components/submit/ListingForm";
import { LISTING_NEEDS } from "@/content/listing";
import { TURNSTILE_ACTION, turnstileSiteKey } from "@/lib/turnstile";

export const metadata: Metadata = {
  title: "List your program | Court Trips",
  description: "Run a tennis, pickleball or padel camp, clinic or getaway? Add it to Court Trips for free.",
  alternates: { canonical: "/list-your-program" },
};

export default function ListYourProgramPage() {
  return (
      <main className={CONTAINER}>
        <PageHeader
          className="mt-6"
          title="List your program"
          introClass={`mt-4 text-ink-soft ${INTRO}`}
          intro={
            <>
              Tennis, pickleball or padel camps, clinics and getaways. It&apos;s free: players book with you directly and we
              never take a cut. We check every listing before it goes live.
            </>
          }
          action={
            <PillLink href="/for-operators" icon={HelpIcon}>
              How listing works
            </PillLink>
          }
          align="stretch"
          aside={
            <div className="rounded-3xl bg-mist px-6 py-5 max-lg:hidden">
              <h2 className="text-[1.0625rem] font-extrabold tracking-[-0.01em]">What you&apos;ll need</h2>
              <ul className="mt-3 space-y-2 text-[0.9375rem]">
                {LISTING_NEEDS.map((need) => (
                  <li key={need} className="flex gap-3">
                    <CheckIcon className="size-5 shrink-0" />
                    {need}
                  </li>
                ))}
              </ul>
            </div>
          }
        />
        <ListingForm siteKey={turnstileSiteKey()} turnstileAction={TURNSTILE_ACTION} />
      </main>
  );
}
