import Link from "next/link";
import { OperatorLogo } from "@/components/OperatorLogo";
import { operatorLogo } from "@/lib/operators";
import type { Operator } from "@/lib/sports";
import { LINK, LINK_QUIET } from "@/lib/ui";

const SHOWN = 12;

// A quiet row of the operators' logos on the home page, each to its operator's page. Those whose logo
// we have come first; the row scrolls sideways when it doesn't fit.
export function OperatorStrip({ operators }: { operators: Operator[] }) {
  if (operators.length === 0) return null;
  const shown = [...operators].sort((a, b) => Number(!!operatorLogo(b.slug)) - Number(!!operatorLogo(a.slug))).slice(0, SHOWN);
  return (
    <section aria-labelledby="operator-strip-heading" className="mt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="operator-strip-heading" className="text-[1.125rem] font-extrabold tracking-[-0.01em]">
          The academies and coaches behind our trips
        </h2>
        <Link href="/operators" className={`text-[0.9375rem] ${LINK}`}>
          All {operators.length} operators
        </Link>
      </div>
      <ul className="-mx-4 mt-4 flex gap-4 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-1 sm:px-1 [&::-webkit-scrollbar]:hidden">
        {shown.map((o) => (
          <li key={o.slug} className="w-[7.5rem] shrink-0">
            <Link href={`/operators/${o.slug}`} className={`flex flex-col items-start gap-2 rounded-xl ${LINK_QUIET}`}>
              <OperatorLogo slug={o.slug} name={o.name} />
              <span className="line-clamp-2 text-[0.8125rem] leading-snug">{o.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
