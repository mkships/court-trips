import type { ReactNode } from "react";
import { H1 } from "@/components/Browse";
import { CourtFallback, SafeImage } from "@/components/SafeImage";
import { tripAlt } from "@/lib/seo";
import type { Listing, Sport } from "@/lib/sports";
import { featuredTiles } from "@/lib/tiles";

// The top of a page, in two columns from laptop widths up: the heading and introduction on the left
// (60%), and something useful on the right (40%): a photo, the key facts or the sport pills. Below that
// it is one stack. Headings have no width cap of their own; they fill their column. Anything that
// belongs under both columns (a bar of facts, a row of chips) goes after the header, at full width.

// the two columns alone, for panels that lay out their own contents (home, about)
export const HEADER_GRID = "lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-x-12";

// the introduction's type; it also stops at 70 characters a line however wide the column is
export const INTRO = "text-[1.0625rem] leading-relaxed";

type Props = {
  title: ReactNode;
  intro?: ReactNode;
  // one pill under the introduction
  action?: ReactNode;
  // the right-hand column
  aside: ReactNode;
  // space above the header, and between the heading and the introduction
  className?: string;
  titleClass?: string;
  introClass?: string;
  // "end" lines the columns up at the bottom; "stretch" is for a photo or panel, with the text centred beside it
  align?: "end" | "stretch";
  // on a phone the aside comes before the heading (pills that choose what the heading counts)
  asideFirst?: boolean;
};

export function PageHeader({ title, intro, action, aside, className = "mt-4", titleClass = H1, introClass = `mt-5 ${INTRO}`, align = "end", asideFirst = false }: Props) {
  return (
    <div className={`${className} ${HEADER_GRID} ${align === "end" ? "lg:items-end" : ""}`}>
      {asideFirst && <div className="min-w-0 lg:order-last">{aside}</div>}
      <div className={`min-w-0 ${align === "stretch" ? "lg:self-center" : ""}`}>
        <h1 className={titleClass}>{title}</h1>
        {intro && <p className={`max-w-[70ch] ${introClass}`}>{intro}</p>}
        {action && <div className="mt-5">{action}</div>}
      </div>
      {!asideFirst && <div className="min-w-0">{aside}</div>}
    </div>
  );
}

// A photo from one of the page's trips, for the right-hand column. It is as tall as the text beside it.
// The trip's own card is usually just below with its cover, so this takes the trip's second photo when
// it has one. Hidden below laptop widths, where the header is one stack; lazy, so phones never fetch it.
export function HeaderPhoto({ tiles }: { tiles: Listing[] }) {
  const withPhotos = tiles.filter((t) => t.photos.length > 0);
  const trip = featuredTiles(withPhotos)[0] ?? withPhotos[0] ?? tiles[0];
  if (!trip) return null;
  const sport = trip.sports[0] as Sport;
  const src = trip.photos[1] ?? trip.photos[0];
  return (
    <div className="relative hidden h-full min-h-[240px] overflow-hidden rounded-3xl bg-rule lg:block">
      {src ? (
        <SafeImage
          sport={sport}
          src={src}
          alt={tripAlt(trip)}
          fill
          fetchPriority="high"
          sizes="(min-width: 1464px) 510px, 40vw"
          className="object-cover"
        />
      ) : (
        <CourtFallback sport={sport} />
      )}
    </div>
  );
}
