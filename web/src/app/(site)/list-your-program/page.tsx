import type { Metadata } from "next";
import { PillLink } from "@/components/PillLink";
import { HelpIcon } from "@/components/icons";
import { H1 } from "@/components/Browse";

import { ListingForm } from "@/components/submit/ListingForm";
import { TURNSTILE_ACTION, turnstileSiteKey } from "@/lib/turnstile";

export const metadata: Metadata = {
  title: "List your program | Court Trips",
  description: "Run a tennis, pickleball or padel camp, clinic or getaway? Add it to Court Trips for free.",
  alternates: { canonical: "/list-your-program" },
};

export default function ListYourProgramPage() {
  return (
      <main className="mx-auto max-w-[880px] px-4 sm:px-8">
        <h1 className={`mt-6 max-w-[20ch] ${H1}`}>
          List your program
        </h1>
        <p className="mt-4 max-w-[60ch] text-[1.0625rem] leading-relaxed text-ink-soft">
          Tennis, pickleball or padel camps, clinics and getaways. It&apos;s free: players book with you directly and we
          never take a cut. We check every listing before it goes live.
        </p>
        <PillLink href="/for-operators" icon={HelpIcon} className="mt-5">
          How listing works
        </PillLink>
        <ListingForm siteKey={turnstileSiteKey()} turnstileAction={TURNSTILE_ACTION} />
      </main>
  );
}
