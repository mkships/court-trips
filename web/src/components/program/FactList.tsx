import type { ReactNode } from "react";

export type FactItem = { icon: (props: { className?: string }) => ReactNode; value: string; detail?: string };

// Facts as plain lines, an icon before each, laid out like the "What's included" and "On site" lists. One fact
// reads as well as six, so nothing needs filling out.
export function FactList({ label, items, className = "" }: { label: string; items: FactItem[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <ul aria-label={label} className={`grid max-w-[640px] gap-x-8 gap-y-3 sm:grid-cols-2 ${className}`}>
      {items.map(({ icon: Icon, value, detail }) => (
        <li key={`${value} ${detail}`} className="flex items-start gap-3 text-[1rem]">
          <Icon className="size-6" />
          <span>
            <span className="font-semibold">{value}</span>
            {detail && ` ${detail}`}
          </span>
        </li>
      ))}
    </ul>
  );
}
