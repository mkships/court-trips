import { initials, operatorLogo } from "@/lib/operators";

// height of the tile, and the space round the logo inside it
const SIZES = {
  xs: { height: 28, pad: 4, widest: 1.8, box: "rounded-md", text: "text-[0.6875rem]" },
  md: { height: 64, pad: 9, widest: 2, box: "rounded-xl", text: "text-[1.25rem]" },
  lg: { height: 104, pad: 14, widest: 2, box: "rounded-2xl", text: "text-[2rem]" },
} as const;

// An operator's logo on a tile, or its initials when we have no logo from its own site. Every tile of a
// size is equally tall; a wide logo gets a wider one so it stays readable, unless `fill` makes
// them all as wide as their column. Decorative: the operator's
// name is always written beside it.
export function OperatorLogo({ slug, name, size = "md", fill = false }: { slug: string | null; name: string; size?: keyof typeof SIZES; fill?: boolean }) {
  const { height, pad, widest, box, text } = SIZES[size];
  const logo = operatorLogo(slug);
  const shape = `flex shrink-0 items-center justify-center overflow-hidden ring-1 ring-ink/10 ${box}`;
  if (!logo)
    return (
      <span aria-hidden="true" className={`bg-mist font-black tracking-[-0.02em] text-ink ${text} ${shape}`} style={{ height, width: fill ? "100%" : height }}>
        {initials(name)}
      </span>
    );
  const width = fill ? "100%" : Math.round(height * Math.min(Math.max(logo.width / logo.height, 1), widest));
  return (
    <span className={shape} style={{ height, width, padding: pad, backgroundColor: logo.background }}>
      {/* a few KB, already at its size (scripts/operators/logos.mjs): next/image would add nothing */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo.file} alt="" width={logo.width} height={logo.height} loading={size === "lg" ? undefined : "lazy"} className="h-full w-full min-w-0 object-contain" />
    </span>
  );
}
