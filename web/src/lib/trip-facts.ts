import { nights, ratioLabel, tripLength } from "@/lib/format";
import type { ProgramDetail } from "@/lib/sports";

export type TripFact = { kind: "coaching" | "group" | "stay" | "length" | "rating" | "courts"; value: string; detail?: string };

const STAY_DETAIL = { on_site_resort: "staying on site", partner_hotel: "at a partner hotel", villa: "in a villa" } as const;

const RATINGS = [
  ["DUPR", "dupr_min", "dupr_max"],
  ["UTR", "utr_min", "utr_max"],
  ["NTRP", "ntrp_min", "ntrp_max"],
] as const;

// What a player weighs up that the trip page says nowhere else. The level is under the trip's name already, so
// it's here only as a rating range. Nothing known means an empty list, never a guess.
export function tripFacts(
  p: Pick<ProgramDetail, "coachingHours" | "ratio" | "accommodation" | "ratings" | "surfaces">,
  session: { start: string; end: string } | null,
): TripFact[] {
  const facts: TripFact[] = [];
  if (p.coachingHours) facts.push({ kind: "coaching", value: `${p.coachingHours} ${p.coachingHours === 1 ? "hour" : "hours"}`, detail: "of coaching" });
  if (p.ratio) {
    const [value] = ratioLabel(p.ratio).split(" per ");
    facts.push({ kind: "group", value, detail: "per coach" });
  }
  if (session) {
    const stay = p.accommodation && p.accommodation in STAY_DETAIL ? STAY_DETAIL[p.accommodation as keyof typeof STAY_DETAIL] : null;
    const value = tripLength(p.accommodation, session);
    facts.push(stay && nights(session.start, session.end) > 0 ? { kind: "stay", value, detail: stay } : { kind: "length", value });
  }
  for (const [name, low, high] of RATINGS) {
    const min = p.ratings[low];
    const max = p.ratings[high];
    if (min == null && max == null) continue;
    const range = min != null && max != null ? `${min}–${max}` : min != null ? `${min}+` : `up to ${max}`;
    facts.push({ kind: "rating", value: `${name} ${range}`, detail: "player rating" });
  }
  if (p.surfaces.length) {
    const list = p.surfaces.map((s) => s.toLowerCase()).join(" and ");
    facts.push({ kind: "courts", value: list[0].toUpperCase() + list.slice(1), detail: "courts" });
  }
  return facts;
}

// Whether any date has a price we can show. An amount saved without its currency doesn't count.
export const datesPriced = (p: Pick<ProgramDetail, "sessions" | "currency">) => !!p.currency && p.sessions.some((s) => s.price != null);
