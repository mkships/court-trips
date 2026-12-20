// The decisions harvest:import makes about a program it has seen before: whether the new reading
// replaces it whole, and if not, which changes are safe to apply straight away and which wait in
// pending_changes for a person. Kept apart from import.mjs (which talks to the database) so the
// rules can be tested on their own.
import { today } from "./validate.mjs";

export const PRICE_TOLERANCE = 0.25;
export const MISSED_RUNS_TO_FLAG = 2;

// the program columns a new reading is compared on, by record key
export const FIELDS = {
  title: "title", organizer: "organizer", description: "description", booking_url: "booking_url", category: "category",
  sports: "sports", level: "level", country: "country", city_region: "city_region", venue_name: "venue_name",
  schedule_notes: "schedule_notes", currency: "currency", price_unit: "price_unit", price_notes: "price_notes",
  inclusions: "inclusions", court_surfaces: "court_surfaces", coaching_hours_total: "coaching_hours_total",
  player_to_coach_ratio: "player_to_coach_ratio", capacity: "capacity", accommodation_type: "accommodation_type",
  coaches: "coaches", languages: "languages", price_min: "price_min", price_max: "price_max",
};
export const NUMERIC = new Set(["price_min", "price_max", "coaching_hours_total"]);
// filled only when empty: a person's value always wins
export const FILL_ONLY = ["lat", "lng", "contact_email", "contact_phone", "theme", "gender", "ratings", "data_quality_score"];

export const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
export const near = (a, b) => a != null && b != null && b > 0 && Math.abs(a - b) / b <= PRICE_TOLERANCE;

export function sessionsDiff(existing, next) {
  const upcoming = existing.filter((s) => s.start_date >= today());
  const byStart = new Map(upcoming.map((s) => [s.start_date, s]));
  const nextStarts = new Set(next.map((s) => s.start_date));
  const removed = upcoming.filter((s) => !nextStarts.has(s.start_date));
  let safe = removed.length === 0;
  let changed = removed.length > 0;
  for (const s of next) {
    const old = byStart.get(s.start_date);
    if (!old) {
      changed = true; // a new date: safe
      continue;
    }
    if (old.end_date !== s.end_date) {
      changed = true;
      safe = false;
    }
    if (old.status !== s.status || old.booking_url !== s.booking_url) changed = true;
    if (!same(old.price_override, s.price_override)) {
      changed = true;
      if (!(old.price_override == null || near(s.price_override, old.price_override))) safe = false;
    }
  }
  return { changed, safe, upcoming };
}

/**
 * What happens to a program already in the database:
 *   "archived": skipped
 *   "replace":  a draft nobody has edited takes the new reading whole
 *   "merge":    live or edited by hand: apply what's safe, propose the rest (planMerge)
 */
export function existingAction(existing) {
  if (existing.status === "archived") return "archived";
  const live = ["active", "sold_out"].includes(existing.status) && !existing.needs_review;
  // the import stamps updated_at and last_seen_at together, so a later updated_at means a person saved it
  const lastHarvest = new Date(existing.last_seen_at ?? existing.scraped_at ?? 0).getTime();
  const editedByHand = new Date(existing.updated_at).getTime() > lastHarvest + 2000;
  return !live && !editedByHand ? "replace" : "merge";
}

/**
 * For a live or hand-edited program: `safe` columns to write now, `pending` to save as
 * pending_changes (null when nothing needs a person), and the sessions diff.
 */
export function planMerge(existing, r, now) {
  const safe = {};
  const fields = {};
  for (const [key, col] of Object.entries(FIELDS)) {
    // numeric columns come back from Postgres as text ("22.5"); compare them as numbers
    const old = NUMERIC.has(col) && existing[col] != null ? Number(existing[col]) : existing[col];
    if (same(old, r[key])) continue;
    if ((key === "price_min" || key === "price_max") && (old == null || near(r[key], old))) safe[col] = r[key];
    else fields[col] = { from: old, to: r[key] };
  }
  const empty = (v) => v == null || same(v, {}) || same(v, []);
  for (const col of FILL_ONLY) if (empty(existing[col]) && !empty(r[col])) safe[col] = r[col];
  const diff = sessionsDiff(existing.sessions_json, r.sessions);
  const pending = {
    foundAt: now,
    ...(Object.keys(fields).length && { fields }),
    ...(diff.changed && !diff.safe && { sessions: { from: diff.upcoming, to: r.sessions } }),
  };
  const proposes = Boolean(pending.fields || pending.sessions);
  return { safe, fields, diff, pending: proposes ? pending : null, proposes, applied: Boolean(Object.keys(safe).length || (diff.changed && diff.safe)) };
}
