import { initials, operatorLogo } from "@/lib/operators";

// height of the tile, and the space round the logo inside it
const SIZES = {
  md: { height: 64, pad: 9, box: "rounded-xl", text: "text-[1.25rem]" },
  lg: { height: 104, pad: 14, box: "rounded-2xl", text: "text-[2rem]" },
} as const;
const WIDEST = 2;

// An operator's logo as a tile beside its name, and as the top of its card. (In a line of text or a pill
// it's the small square of OperatorMark.) Each takes the colour the logo was made for and shows initials when we have
// no logo from the operator. Both are decorative: the operator's name is always written beside them.

// Every tile of a size is equally tall; a wide logo gets a wider one so it stays readable.
export function OperatorLogo({ slug, name, size = "md" }: { slug: string | null; name: string; size?: keyof typeof SIZES }) {
  const { height, pad, box, text } = SIZES[size];
  const logo = operatorLogo(slug);
  const shape = `flex shrink-0 items-center justify-center overflow-hidden ring-1 ring-ink/10 ${box}`;
  if (!logo)
    return (
      <span aria-hidden="true" className={`bg-mist font-black tracking-[-0.02em] text-ink ${text} ${shape}`} style={{ height, width: height }}>
        {initials(name)}
      </span>
    );
  const width = Math.round(height * Math.min(Math.max(logo.width / logo.height, 1), WIDEST));
  return (
    <span className={shape} style={{ height, width, padding: pad, backgroundColor: logo.background }}>
      {/* a few KB, already at its size (scripts/operators/logos.mjs): next/image would add nothing */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo.file} alt="" width={logo.width} height={logo.height} loading={size === "lg" ? undefined : "lazy"} className="h-full w-full min-w-0 object-contain" />
    </span>
  );
}

// The top of an operator's card: the logo centred on a panel of its own colour. `className` gives the panel its shape.
export function OperatorPanel({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const logo = operatorLogo(slug);
  return (
    <span
      aria-hidden="true"
      className={`flex items-center justify-center overflow-hidden ${logo ? "" : "bg-mist"} ${className}`}
      style={logo ? { backgroundColor: logo.background } : undefined}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logo.file}
          alt=""
          width={logo.width}
          height={logo.height}
          loading="lazy"
          className="h-[52%] w-[66%] object-contain transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
        />
      ) : (
        <span className="text-[2.75rem] font-black tracking-[-0.03em] text-ink/70">{initials(name)}</span>
      )}
    </span>
  );
}
