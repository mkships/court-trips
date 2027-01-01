import type { ReactNode } from "react";

export type Stat = { icon: (props: { className?: string }) => ReactNode; value: ReactNode; label: string };

// The size of Court Trips in numbers, on the home and about panels: each figure with its icon beside
// it, in even columns across the panel. On a phone the icons sit above the figures, so three still share one row.
export function Stats({ items, className = "" }: { items: Stat[]; className?: string }) {
  return (
    <dl className={`grid grid-cols-3 gap-x-4 gap-y-5 sm:gap-x-10 ${className}`}>
      {items.map(({ icon: Icon, value, label }) => (
        <div key={label} className="flex flex-col items-start sm:grid sm:grid-cols-[auto_1fr] sm:items-center sm:gap-x-3.5">
          <Icon className="-ml-1 size-9 sm:col-start-1 sm:row-span-2 sm:row-start-1 sm:size-10 xl:size-12" />
          <dt className="order-last text-[0.9375rem] text-ink-soft sm:col-start-2 sm:row-start-2">{label}</dt>
          <dd className="mt-2 text-[2rem] leading-none font-black tracking-[-0.03em] tabular-nums sm:col-start-2 sm:row-start-1 sm:mt-0 xl:text-[2.5rem]">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
