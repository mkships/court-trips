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
};
export type OperatorLogo = { file: string; width: number; height: number; background: string; source: string };

export type OperatorProfile = {
  website: string | null;
  bio: string | null;
  base: string | null;
  email: string | null;
  phone: string | null;
  reviews: { site: string; url: string }[];
};

const PROFILES = profiles as Record<string, Sourced | undefined>;
const LOGOS = logos as Record<string, OperatorLogo | undefined>;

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

export const operatorLogo = (slug: string | null) => (slug ? LOGOS[slug] : undefined) ?? null;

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
