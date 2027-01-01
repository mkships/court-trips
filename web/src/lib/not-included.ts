import type { ProgramDetail } from "@/lib/sports";

// What a trip's price leaves out, for the "Not included" list. There is no field for it: it comes from the
// accommodation type and from price notes that say it outright ("Lunch and housing not included").
// A note is only used when every item in it is one of these plain nouns; anything with a condition or a
// wording we don't know stays in the price notes, where it's shown as written, instead of being guessed at.
const ITEMS =
  /^(?:(?:international|return|airport|local|hotel|travel|court|racket|racquet|paddle|equipment|tournament|entry|resort|tourist|city) )?(?:accommodation|housing|lodging|hotel|flights?|airfare|travel|transport|transportation|transfers?|meals?|breakfasts?|lunch|lunches|dinners?|food|drinks?|alcohol|insurance|visas?|tips|gratuities|taxes|tax|vat|fees?|rental|hire|rackets?|racquets?|paddles?|equipment)$/;

const AFTER = /^(.+?),? (?:is |are )?(?:not included|excluded|not covered)$/; // "Flights are not included"
const BEFORE = /^(?:(?:prices? |this )?(?:excludes?|excluding)|(?:prices? )?(?:does|do) not include|not included:) (.+)$/; // "Excludes flights"

function fromNotes(notes: string): string[] {
  return notes
    .toLowerCase()
    .split(/[.;()\n]+/)
    .flatMap((clause) => {
      const said = clause.trim().match(AFTER) ?? clause.trim().match(BEFORE);
      if (!said) return [];
      const items = said[1].split(/,\s*(?:and |or )?|\s+(?:and|or|&)\s+/).map((item) => item.trim());
      return items.every((item) => ITEMS.test(item)) ? items : [];
    });
}

const STAY = /accommodation|housing|lodging|hotel|nights?\b|room|villa/;

export function notIncluded(program: Pick<ProgramDetail, "accommodation" | "priceNotes" | "inclusions">): string[] {
  const noted = fromNotes(program.priceNotes ?? "");
  const items = program.accommodation === "not_included" && !noted.some((item) => STAY.test(item)) ? ["accommodation", ...noted] : noted;
  const included = program.inclusions.map((item) => item.toLowerCase());
  // never list the same thing on both sides
  return [...new Set(items)].filter((item) => !included.some((i) => i.includes(item) || (STAY.test(item) && STAY.test(i))));
}
