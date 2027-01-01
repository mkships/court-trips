import logos from "../../data/operator-logos.json";
import profiles from "../../data/operators.json";
import type { Operator } from "@/lib/sports";

// What an operator's page says about it beyond its trips. Everything in data/operators.json comes from
// the operator's own website, with the page it was read on beside it; what isn't there is left out.
// A website or description saved in admin wins over the file's.

type Sourced = {
  website: string;
  bio?: string;
  bioSource?: string | string[];
  base?: string;
  baseSource?: string;
  email?: string;
  phone?: string;
  contactSource?: string;
  // only when the email is on another page than the phone
  emailSource?: string;
  // public review pages the operator links to from its own site (reviewsSource)
  reviews?: { site: string; url: string }[];
  reviewsSource?: string;
  logoSource?: string;
  // the square icon the site names for phones' home screens; "none" when it has no usable one
  markSource?: string;
  // no icon on the site, but a symbol in the logo we have: [left, top, width, height] in that file
  markCrop?: number[];
  // instead of a source page: a file the owner sent us (scripts/operators/supplied)
  logoFile?: string;
  markFile?: string;
};

export type OperatorLogo = {
  file: string;
  width: number;
  height: number;
  // the colour the logo was made for, which its tile takes
  background: string;
  source: string;
  // the logo in white alone, for the footer
  white?: { file: string; width: number; height: number };
};
// a square with its background and margin in it
export type OperatorMark = { file: string; source: string };

export type OperatorProfile = {
  website: string | null;
  bio: string | null;
  base: string | null;
  email: string | null;
  phone: string | null;
  reviews: { site: string; url: string }[];
};

const PROFILES = profiles as Record<string, Sourced | undefined>;
// an operator can have a square icon and no logo
const LOGOS = logos as Record<string, (Partial<OperatorLogo> & { mark?: OperatorMark }) | undefined>;

export function operatorProfile(operator: Pick<Operator, "slug" | "website" | "description">): OperatorProfile {
  const sourced = PROFILES[operator.slug];
  return {
    website: operator.website || sourced?.website || null,
    bio: operator.description || sourced?.bio || null,
    base: sourced?.base ?? null,
    email: sourced?.email ?? null,
    phone: sourced?.phone ?? null,
    reviews: sourced?.reviews ?? [],
  };
}

export function operatorLogo(slug: string | null): OperatorLogo | null {
  const logo = slug ? LOGOS[slug] : undefined;
  return logo?.file ? (logo as OperatorLogo) : null;
}

export const operatorMark = (slug: string | null) => (slug ? LOGOS[slug]?.mark : undefined) ?? null;

const SMALL_WORDS = new Set(["the", "of", "in", "and", "at", "de", "van", "der"]);

// "Active Away" is AA: the first letters of its first two telling words.
export function initials(name: string) {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const telling = words.filter((w) => !SMALL_WORDS.has(w.toLowerCase()));
  return (telling.length ? telling : words)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

// "+44 (0)20 7965 7277" → "tel:+442079657277": a 0 in brackets is only dialled at home
export const telHref = (phone: string) => `tel:${phone.replace(/\(0\)/g, "").replace(/[^\d+]/g, "")}`;
