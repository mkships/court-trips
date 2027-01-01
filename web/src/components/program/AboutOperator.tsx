import Link from "next/link";
import { ExternalIcon } from "@/components/icons";
import { OperatorLogo } from "@/components/OperatorLogo";
import { operatorProfile } from "@/lib/operators";
import { SPORT_NAMES, type Operator, type Sport } from "@/lib/sports";
import { BTN_OUTLINE } from "@/lib/ui";

// Who runs the trip, near the end of its page, with the way to their other trips and their own site.
export function AboutOperator({ operator, sports }: { operator: Operator; sports: Sport[] }) {
  const profile = operatorProfile(operator);
  const n = operator.programSlugs.length;
  const line = [sports.map((s) => SPORT_NAMES[s]).join(", "), profile.base && `Based in ${profile.base}`].filter(Boolean).join(" · ");
  return (
    <div className="max-w-[640px] rounded-3xl p-5 ring-1 ring-rule sm:p-6">
      <div className="flex items-center gap-4">
        <OperatorLogo slug={operator.slug} name={operator.name} />
        <div className="min-w-0">
          <p className="text-[1.125rem] leading-snug font-extrabold text-balance">{operator.name}</p>
          <p className="mt-0.5 text-[0.9375rem] text-ink-soft">{line}</p>
        </div>
      </div>
      {profile.bio && <p className="mt-4 text-[1rem] leading-relaxed">{profile.bio}</p>}
      <p className="mt-5 flex flex-wrap gap-2.5 text-[0.9375rem]">
        <Link href={`/operators/${operator.slug}`} className={`px-4 py-2 ${BTN_OUTLINE}`}>
          {n === 1 ? `More about ${operator.name}` : `All ${n} trips from ${operator.name}`}
        </Link>
        {profile.website && (
          <a href={profile.website} target="_blank" rel="noopener noreferrer" className={`px-4 py-2 ${BTN_OUTLINE}`}>
            Visit their website
            <ExternalIcon className="size-4" />
          </a>
        )}
      </p>
    </div>
  );
}
