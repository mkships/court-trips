import { CONTACT_EMAIL, siteUrl } from "@/lib/site";
import { BTN_OUTLINE } from "@/lib/ui";

// Opens an email that already names the trip, so a report always says which listing it's about.
export function ReportListing({ title, slug }: { title: string; slug: string }) {
  const subject = `Something wrong: ${title}`;
  const body = `Listing: ${new URL(`/programs/${slug}`, siteUrl())}\n\nWhat's wrong:\n`;
  return (
    <p className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-rule pt-5 text-[0.9375rem] text-ink-soft">
      Something wrong with this listing?
      <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`} className={`px-3.5 py-1.5 text-[0.875rem] text-ink ${BTN_OUTLINE}`}>
        Tell us
      </a>
    </p>
  );
}
