import { tripLength } from "@/lib/format";
import type { ProgramDetail } from "@/lib/sports";

// What the compare page (/compare) works out from the trips it's given. The trips are in its address,
// ?t=slug&t=slug, so a comparison can be shared.

export const MAX_COMPARE = 4;

export const compareHref = (slugs: string[]) =>
  slugs.length ? `/compare?${new URLSearchParams(slugs.map((slug) => ["t", slug]))}` : "/compare";

// The trips an address asks for: each once, in order, and no more than fit.
export function comparedSlugs(t: string | string[] | undefined) {
  return [...new Set([t ?? []].flat().filter(Boolean))].slice(0, MAX_COMPARE);
}

// The lowest price of its upcoming dates, like its card shows.
export function priceFrom({ sessions, priceMin }: Pick<ProgramDetail, "sessions" | "priceMin">) {
  const prices = sessions.flatMap((s) => (s.price == null ? [] : [s.price]));
  return prices.length ? Math.min(...prices) : priceMin;
}

// Each length its dates come in, shortest first: ["3 nights", "7 nights"]
export function lengths(program: ProgramDetail) {
  const sorted = [...program.sessions].sort((a, b) => span(a) - span(b));
  return [...new Set(sorted.map((s) => tripLength(program.accommodation, s)))];
}
const span = (s: { start: string; end: string }) => Date.parse(s.end) - Date.parse(s.start);
