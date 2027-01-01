import { CONTACT_EMAIL, siteUrl } from "@/lib/site";
import { LINK } from "@/lib/ui";

// Opens an email that already names the trip, so a report always says which listing it's about.
export function ReportListing({ title, slug }: { title: string; slug: string }) {
  const subject = `Something wrong: ${title}`;
  const body = `Listing: ${new URL(`/programs/${slug}`, siteUrl())}\n\nWhat's wrong:\n`;
  return (
    <p className="mt-10 border-t border-rule pt-5 text-[0.9375rem] text-ink-soft">
      Something wrong with this listing?{" "}
      <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`} className={`text-ink ${LINK}`}>
        Tell us
      </a>
    </p>
  );
}
