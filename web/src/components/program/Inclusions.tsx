import { CheckIcon, CrossIcon } from "@/components/icons";

// What the price covers and what it doesn't, side by side from tablets up. A side with nothing known is left
// out, and the other then spreads over both columns.
export function Inclusions({ included, excluded }: { included: string[]; excluded: string[] }) {
  const alone = included.length === 0 || excluded.length === 0;
  return (
    <div className="grid max-w-[640px] gap-x-8 gap-y-7 sm:grid-cols-2">
      {included.length > 0 && <List title="Included" items={included} icon={CheckIcon} wide={alone} />}
      {excluded.length > 0 && <List title="Not included" items={excluded} icon={CrossIcon} wide={alone} />}
    </div>
  );
}

function List({ title, items, icon: Icon, wide }: { title: string; items: string[]; icon: typeof CheckIcon; wide: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <h3 className="text-[1rem] font-extrabold">{title}</h3>
      <ul className={`mt-3 grid gap-x-8 gap-y-3 ${wide ? "sm:grid-cols-2" : ""}`}>
        {items.map((item) => (
          <li key={item} className="flex items-start gap-3 text-[1rem]">
            <Icon className="size-6" />
            <span className="first-letter:uppercase">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
