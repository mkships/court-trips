import { PRICE_UNIT_NAMES, money } from "@/lib/format";
import { landingNoun, type Facts, type Landing } from "@/lib/landing";

// The questions people ask before booking, answered from what's listed. The landing page shows them under
// "Good to know" and puts the same words in its FAQPage data, so the two can't drift apart.
// A question the listings can't answer (no prices, no dates) is left out.

// A price inside an answer stays a number, so the page can show it in the visitor's currency.
export type Price = { amount: number; currency: string };
export type Faq = { topic: "price" | "dates" | "level" | "booking"; question: string; answer: (string | Price)[] };

export const shortMonth = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
};
const monthName = (mm: string) => new Date(Date.UTC(2000, Number(mm) - 1, 1)).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });

export function faqsFor(page: Landing, { cheapest, firstMonth, lastMonth, busiest, beginners, trips }: Facts): Faq[] {
  const faqs: Faq[] = [];
  if (cheapest)
    faqs.push({
      topic: "price",
      question: `How much does a ${landingNoun(page)} cost?`,
      answer: [
        `The ${trips === 1 ? "trip" : `${trips} trips`} listed here start from `,
        { amount: cheapest.amount, currency: cheapest.currency },
        `${cheapest.unit ? ` ${PRICE_UNIT_NAMES[cheapest.unit]}` : ""}. What a price covers varies: some include the hotel and meals, others are coaching only, so check what's included on each trip.`,
      ],
    });
  if (firstMonth && lastMonth)
    faqs.push({
      topic: "dates",
      question: "When do they run?",
      answer: [
        firstMonth === lastMonth
          ? `The dates listed are in ${shortMonth(firstMonth)}.`
          : `The dates listed run from ${shortMonth(firstMonth)} to ${shortMonth(lastMonth)}.`,
        busiest.length === 2 ? ` Most trips start in ${monthName(busiest[0])} and ${monthName(busiest[1])}.` : "",
        " New dates are added as operators publish them.",
      ],
    });
  faqs.push({
    topic: "level",
    question: "How good do I need to be?",
    answer: [
      beginners === trips
        ? "Every trip listed here takes beginners or all levels."
        : beginners === 0
          ? "The trips listed here are for intermediate and advanced players."
          : `${beginners} of the ${trips} trips take beginners or all levels; the rest are for intermediate or advanced players.`,
      " Each trip shows its level, and its page has the rating range where the operator gives one.",
    ],
  });
  faqs.push({
    topic: "booking",
    question: "How do I book?",
    answer: [
      "With the operator. Every trip links to the operator's own booking page, where you book and pay. Court Trips charges nothing and takes no commission.",
    ],
  });
  return faqs;
}

// An answer as plain text, its price in the operator's currency.
export const answerText = (faq: Faq) => faq.answer.map((part) => (typeof part === "string" ? part : money(part.amount, part.currency))).join("");
