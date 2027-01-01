import { countryCode } from "@/lib/country-info";
import { answerText, type Faq } from "@/lib/faq";
import { siteUrl } from "@/lib/site";
import { SPORT_NAMES, type Operator, type ProgramDetail, type Sport, type Venue } from "@/lib/sports";

// Structured data (schema.org, as JSON-LD): the same facts a page shows, in the form search engines
// read to draw breadcrumbs, dates and prices under a result. Each function returns one object for
// <JsonLd> (src/components/JsonLd.tsx). Only say here what the page itself says.

const abs = (path: string) => new URL(path, siteUrl()).toString();

export type Crumb = { name: string; href: string };

export const breadcrumbs = (crumbs: Crumb[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.href) })),
});

export const itemList = (name: string, items: { name: string; href: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name,
  numberOfItems: items.length,
  itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, url: abs(item.href) })),
});

export const faqPage = (faqs: Faq[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: answerText(faq) } })),
});

export const organization = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Court Trips",
  url: abs("/"),
  logo: abs("/icons/icon-512.png"),
  description: "An independent guide to coached tennis, pickleball and padel camps, clinics and getaways.",
});

export const website = () => ({ "@context": "https://schema.org", "@type": "WebSite", name: "Court Trips", url: abs("/") });

const AVAILABILITY = { available: "InStock", waitlist: "LimitedAvailability", sold_out: "SoldOut" } as const;
// a search engine reads a handful of dates, not a season's worth
const MAX_EVENTS = 10;

const address = ({ place, country }: { place: string | null; country: string | null }) => ({
  "@type": "PostalAddress",
  // a listing with no town has its country as its place
  addressLocality: place && place !== country ? place : undefined,
  addressCountry: countryCode(country) ?? country ?? undefined,
});

const placeOf = (program: ProgramDetail) => ({
  "@type": "Place",
  name: program.venueName ?? program.place ?? program.country ?? program.title,
  address: address(program),
});

const operatorOf = (program: ProgramDetail) => ({
  "@type": "Organization",
  name: program.organizer,
  url: program.operatorWebsite ?? (program.operatorSlug ? abs(`/operators/${program.operatorSlug}`) : undefined),
});

// A trip: one event per upcoming set of dates, or a single TouristTrip when its dates aren't announced
// (an Event must have a start date).
export function tripData(program: ProgramDetail) {
  return program.sessions.length > 0 ? tripEvents(program) : [undatedTrip(program)];
}

const images = (photos: string[]) => (photos.length ? photos.slice(0, 3).map((p) => abs(p)) : undefined);

function tripEvents(program: ProgramDetail) {
  const url = abs(`/programs/${program.slug}`);
  return program.sessions.slice(0, MAX_EVENTS).map((s) => ({
    "@context": "https://schema.org",
    "@type": "Event",
    name: program.title,
    description: program.description || undefined,
    startDate: s.start,
    endDate: s.end,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    url: `${url}?date=${s.start}`,
    image: images(program.photos),
    location: placeOf(program),
    organizer: operatorOf(program),
    // an offer needs a price, so a trip priced on request has none
    offers:
      s.price != null && program.currency
        ? {
            "@type": "Offer",
            price: s.price,
            priceCurrency: program.currency,
            availability: `https://schema.org/${AVAILABILITY[s.status]}`,
            // the operator takes the booking; this page is where the offer is described and linked from
            url,
          }
        : undefined,
  }));
}

// TouristTrip has no location or organizer of its own: schema.org's names for them are itinerary and
// provider. With no dates there's no availability to state, and the price is the operator's usual range.
function undatedTrip(program: ProgramDetail) {
  const url = abs(`/programs/${program.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: program.title,
    description: program.description || undefined,
    url,
    image: images(program.photos),
    itinerary: placeOf(program),
    provider: operatorOf(program),
    offers:
      program.priceMin != null && program.currency
        ? {
            "@type": "AggregateOffer",
            lowPrice: program.priceMin,
            highPrice: program.priceMax ?? undefined,
            priceCurrency: program.currency,
            url,
          }
        : undefined,
  };
}

// Every one of these is a LocalBusiness, which is what gives a venue an address and facilities.
const VENUE_TYPES: Record<Venue["kind"], string | string[]> = {
  resort: ["Resort", "SportsActivityLocation"],
  hotel: ["Hotel", "SportsActivityLocation"],
  club: "SportsActivityLocation",
  academy: "SportsActivityLocation",
};

// A resort, hotel, club or academy: where it is, its courts and what's on site. Ratings stay out:
// search engines don't accept ones collected from other sites.
export function venueData(venue: Venue) {
  const page = abs(`/resorts/${venue.slug}`);
  const stays = venue.kind === "resort" || venue.kind === "hotel";
  return {
    "@context": "https://schema.org",
    "@type": VENUE_TYPES[venue.kind],
    name: venue.name,
    description: venue.description ?? undefined,
    url: page,
    sameAs: venue.website || undefined,
    image: images(venue.photos),
    address: address(venue),
    starRating: stays && venue.stars ? { "@type": "Rating", ratingValue: venue.stars } : undefined,
    amenityFeature: [
      ...venue.courts.map((c) => ({
        "@type": "LocationFeatureSpecification",
        name: courtName(c),
        // how many, where the venue says
        value: c.count ?? true,
      })),
      ...venue.amenities.map((name) => ({ "@type": "LocationFeatureSpecification", name, value: true })),
    ],
  };
}

// "Indoor clay tennis courts"
const courtName = (c: Venue["courts"][number]) =>
  [c.indoor ? "indoor" : null, c.surface?.toLowerCase(), c.sport, "courts"]
    .filter(Boolean)
    .join(" ")
    .replace(/^./, (ch) => ch.toUpperCase());

// An operator, with the sports of its listed trips. `logo` is the path of its logo, when we have one.
export function operatorData(operator: Operator, sports: Sport[], logo?: string) {
  const page = abs(`/operators/${operator.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: operator.name,
    description: operator.description ?? undefined,
    url: page,
    sameAs: operator.website || undefined,
    logo: logo ? abs(logo) : undefined,
    knowsAbout: sports.map((s) => SPORT_NAMES[s]),
  };
}
