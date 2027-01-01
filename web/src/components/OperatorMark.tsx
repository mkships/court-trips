import { initials, operatorMark } from "@/lib/operators";

// An operator's logo as a small square, for a line of text or a pill. Logos come in every shape, and a wide
// wordmark can't be read this small, so this shows the operator's square icon instead: each one is saved at the
// same size with the same margin (scripts/operators/logos.mjs --marks). Its initials when it has none.
// `size` is in pixels; `round` suits a pill. Decorative: always write the operator's name beside it.
export function OperatorMark({ slug, name, size = 28, round = false }: { slug: string | null; name: string; size?: number; round?: boolean }) {
  const mark = operatorMark(slug);
  const shape = `shrink-0 overflow-hidden ring-1 ring-ink/10 ${round ? "rounded-full" : "rounded-md"}`;
  if (!mark)
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center bg-mist font-extrabold text-ink ${shape}`}
        style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
      >
        {initials(name)}
      </span>
    );
  return (
    // 1 to 4 KB, already small: next/image would add nothing
    // eslint-disable-next-line @next/next/no-img-element
    <img src={mark.file} alt="" width={size} height={size} loading="lazy" className={`block ${shape}`} style={{ width: size, height: size }} />
  );
}
