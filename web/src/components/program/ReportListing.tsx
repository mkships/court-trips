import { PillLink } from "@/components/PillLink";
import { MailIcon } from "@/components/icons";
import { CONTACT_EMAIL, siteUrl } from "@/lib/site";
import { SUBSECTION } from "@/lib/ui";

// Opens an email that already names the trip, so a report always says which listing it's about.
export function ReportListing({ title, slug }: { title: string; slug: string }) {
  const subject = `Something wrong: ${title}`;
  const body = `Listing: ${new URL(`/programs/${slug}`, siteUrl())}\n\nWhat's wrong:\n`;
  return (
    <p className={`${SUBSECTION} flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-rule pt-6 text-[0.9375rem] text-ink-soft`}>
      Something wrong with this listing?
      <PillLink href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`} icon={MailIcon}>
        Tell us
      </PillLink>
    </p>
  );
}
