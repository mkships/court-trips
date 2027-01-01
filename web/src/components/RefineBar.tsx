"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useCurrency } from "@/components/Currency";
import { parseMax, searchHref, type SearchKey, type SearchValues } from "@/lib/filters";
import { money } from "@/lib/format";
import type { Sport } from "@/lib/sports";
import { PILL } from "@/lib/ui";

// Above the results on /trips: a maximum price, an operator and the order. Each choice applies at once
// and is kept in the address, like the rest of the search. Native selects, so a phone shows its own picker.

const STEPS = [250, 500, 1000, 1500, 2000, 3000, 5000];
// the same steps in currencies whose unit is worth much less
const SCALE: Record<string, number> = { JPY: 100, INR: 100, SEK: 10, HKD: 10 };

type Props = { sport: Sport; values: SearchValues; operators: { name: string; trips: number }[] };

export function RefineBar({ sport, values, operators }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  // prices are offered in the currency the visitor sees them in; dollars until they choose one
  const currency = useCurrency() ?? parseMax(values.max)?.currency ?? "USD";
  const steps = STEPS.map((n) => `${n * (SCALE[currency] ?? 1)}${currency}`);
  // a maximum from a shared link may not be one of the steps
  if (values.max && !steps.includes(values.max)) steps.unshift(values.max);

  const choose = (key: SearchKey, value: string) =>
    start(() => router.push(searchHref(sport, "programs", { ...values, [key]: value || undefined }), { scroll: false }));
  const priceLabel = (value: string) => {
    const max = parseMax(value)!;
    return `Up to ${money(max.amount, max.currency)}`;
  };

  return (
    <div aria-busy={pending} className={`mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap transition-opacity ${pending ? "opacity-60" : ""}`}>
      <Select label="Maximum price" value={values.max ?? ""} onChange={(v) => choose("max", v)}>
        <option value="">Any price</option>
        {steps.map((s) => (
          <option key={s} value={s}>
            {priceLabel(s)}
          </option>
        ))}
      </Select>
      <Select label="Operator" value={values.operator ?? ""} onChange={(v) => choose("operator", v)} className="max-sm:order-last max-sm:col-span-2">
        <option value="">Any operator</option>
        {/* one that the other filters rule out is still the one chosen */}
        {values.operator && !operators.some((o) => o.name === values.operator) && <option value={values.operator}>{values.operator} (0)</option>}
        {operators.map((o) => (
          <option key={o.name} value={o.name}>
            {o.name} ({o.trips})
          </option>
        ))}
      </Select>
      <Select label="Sort by" value={values.sort ?? ""} onChange={(v) => choose("sort", v)} className="sm:ml-auto">
        <option value="">Soonest date</option>
        <option value="price">Lowest price</option>
      </Select>
    </div>
  );
}

type SelectProps = { label: string; value: string; onChange: (value: string) => void; className?: string; children: React.ReactNode };

function Select({ label, value, onChange, className = "", children }: SelectProps) {
  return (
    <label className={`relative block max-w-full ${className}`}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full cursor-pointer [field-sizing:content] sm:w-auto sm:max-w-[16rem] appearance-none truncate py-1.5 pr-9 pl-4 text-[0.9375rem] ${PILL}`}
      >
        {children}
      </select>
      <svg viewBox="0 0 12 12" className="pointer-events-none absolute top-1/2 right-3.5 size-3 -translate-y-1/2" aria-hidden="true">
        <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </label>
  );
}
