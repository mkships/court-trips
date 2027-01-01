import type { Metadata } from "next";
import { H1 } from "@/components/Browse";
import { INTRO } from "@/components/PageHeader";
import { PillLink } from "@/components/PillLink";
import { ListingForm } from "@/components/submit/ListingForm";
import { TURNSTILE_ACTION, turnstileSiteKey } from "@/lib/turnstile";

export const metadata: Metadata = {
  title: "List your program | Court Trips",
  description: "Run a tennis, pickleball or padel camp, clinic or getaway? Add it to Court Trips for free.",
  alternates: { canonical: "/list-your-program" },
};

// A form reads top to bottom, so the whole page is one centred column of its own, narrower than PAGE.
export default function ListYourProgramPage() {
  return (
    <main className="mx-auto max-w-[880px] px-4 sm:px-8">
      <h1 className={`mt-6 ${H1}`}>List your program</h1>
      <p className={`mt-4 max-w-[70ch] text-ink-soft ${INTRO}`}>
        Tennis, pickleball or padel camps, clinics and getaways. It&apos;s free: players book with you directly and we
        never take a cut. We check every listing before it goes live.
      </p>
      <div className="mt-5">
        <PillLink href="/for-operators">How listing works</PillLink>
      </div>
      <ListingForm siteKey={turnstileSiteKey()} turnstileAction={TURNSTILE_ACTION} />
    </main>
  );
}
