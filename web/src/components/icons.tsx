import type { ReactNode, SVGProps } from "react";
import type { Listing } from "@/lib/sports";

// Court Trips icons: rounded line drawings on a 24px grid, with one shape filled in the ball
// colour. Strokes use currentColor, so they follow the text they sit beside.

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { accent?: string };

function Icon({ className = "size-5", children, ...rest }: IconProps & { children: ReactNode }) {
  const svg = { ...rest };
  delete svg.accent; // read by each icon for its fill; not an SVG attribute
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      {...svg}
    >
      {children}
    </svg>
  );
}

const fill = (accent?: string) => accent ?? "var(--color-ball)";

// --- program kinds ---------------------------------------------------------------------------

export function CampIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5 3.5 19.5h17L12 5Z" fill={fill(props.accent)} />
      <path d="M12 5 10.4 2.5M12 5l1.6-2.5M9 19.5l3-6 3 6" />
    </Icon>
  );
}

export function ClinicIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="14.5" r="5" fill={fill(props.accent)} />
      <path d="M9 9.5h11v3.6h-6.4" />
      <circle cx="9" cy="14.5" r="1.4" />
      <path d="M5.5 10.9 3.4 8.6" />
    </Icon>
  );
}

export function GetawayIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7 14.5a5 5 0 0 1 10 0Z" fill={fill(props.accent)} />
      <path d="M3 14.5h18M12 4.5v2M5.6 7.6 7 9M18.4 7.6 17 9" />
      <path d="M5 18.5c1.4 0 1.4.9 2.8.9s1.4-.9 2.8-.9 1.4.9 2.8.9 1.4-.9 2.8-.9 1.4.9 2.8.9" />
    </Icon>
  );
}

export function CategoryIcon({ category, ...props }: IconProps & { category: Listing["category"] }) {
  if (category === "camp") return <CampIcon {...props} />;
  if (category === "clinic") return <ClinicIcon {...props} />;
  return <GetawayIcon {...props} />;
}

// --- playing level ---------------------------------------------------------------------------
// One level fills the bars up to it, like a signal; a span ("Intermediate+") fills the levels it
// covers; every level is a group of people.

const STEPS = ["beginner", "intermediate", "advanced"] as const;

export function LevelIcon({ level, ...props }: IconProps & { level: readonly string[] }) {
  const steps = STEPS.map((s) => level.includes(s));
  const count = steps.filter(Boolean).length;
  if (level.includes("all levels") || count === 0 || count === STEPS.length) return <PeopleIcon {...props} />;
  const top = steps.lastIndexOf(true);
  const bars = [
    { x: 4, h: 6 },
    { x: 10.25, h: 10 },
    { x: 16.5, h: 14 },
  ];
  return (
    <Icon {...props}>
      {bars.map((b, i) => {
        const on = count === 1 ? i <= top : steps[i];
        return (
          <rect
            key={b.x}
            x={b.x}
            y={20 - b.h}
            width="3.5"
            height={b.h}
            rx="1.2"
            fill={on ? fill(props.accent) : "none"}
            strokeOpacity={on ? 1 : 0.35}
          />
        );
      })}
    </Icon>
  );
}

// --- what's included -------------------------------------------------------------------------

export function TicketIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 7.5h17V10a2 2 0 0 0 0 4v2.5h-17V14a2 2 0 0 0 0-4V7.5Z" fill={fill(props.accent)} />
      <path d="M14.5 8v1.5M14.5 11.25v1.5M14.5 14.5V16" />
    </Icon>
  );
}

export function PeopleIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="8" r="3.2" fill={fill(props.accent)} />
      <path d="M3 19.5a6 6 0 0 1 12 0M15.5 4.9a3.2 3.2 0 0 1 0 6.2M17.5 13.9a6 6 0 0 1 3.5 5.6" />
    </Icon>
  );
}

// What doesn't belong: the check's quiet opposite, so it has no ball colour.
export function CrossIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" strokeOpacity={0.35} />
      <path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6" />
    </Icon>
  );
}

// filled when the trip is saved, so its colour comes from `accent`
export function HeartIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 20s-7.8-4.6-7.8-10.3A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.8 2.5C19.8 15.4 12 20 12 20Z" fill={props.accent ?? "none"} />
    </Icon>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" fill={fill(props.accent)} />
      <path d="m8 12.3 2.7 2.7L16 9.7" />
    </Icon>
  );
}

// --- plain line icons for labels -------------------------------------------------------------

export function CalendarIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </Icon>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />
    </Icon>
  );
}

export function PinIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </Icon>
  );
}

export function StoreIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 10v10.5h16V10M3 6.5 4.5 3.5h15L21 6.5v1a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0v-1ZM9.5 20.5v-5h5v5" />
    </Icon>
  );
}

// --- how Court Trips works (home page): the label icons above, with one shape in the ball colour ---

export function FindIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" fill={fill(props.accent)} />
      <circle cx="12" cy="9.5" r="2.5" fill="var(--color-paper)" />
    </Icon>
  );
}

// --- what Court Trips covers, in numbers (home and about pages) -------------------------------

export function SuitcaseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="8" width="18" height="11.5" rx="2.5" fill={fill(props.accent)} />
      <path d="M8.5 8V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2M7.5 8v11.5M16.5 8v11.5" />
    </Icon>
  );
}

export function FlagIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.5 4.5c2.3-1.3 4.6-1.3 7 0s4.7 1.3 7 0v9c-2.3 1.3-4.6 1.3-7 0s-4.7-1.3-7 0v-9Z" fill={fill(props.accent)} />
      <path d="M5.5 3v18" />
    </Icon>
  );
}

export function GlobeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" fill={fill(props.accent)} />
      <path d="M3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3Z" />
    </Icon>
  );
}

export function CompareIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
      <rect x="7" y="12.8" width="4.2" height="4.2" rx="1" fill={fill(props.accent)} />
      <path d="M14.5 13.5h2.5M14.5 16.5h2.5" />
    </Icon>
  );
}

export function BookDirectIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 6.5 4.5 3.5h15L21 6.5v1a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0v-1Z" fill={fill(props.accent)} />
      <path d="M4 10v10.5h16V10M9.5 20.5v-5h5v5" />
    </Icon>
  );
}

export function ExternalIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14 4.5h5.5V10M19.5 4.5 11 13M17 14v4a2.5 2.5 0 0 1-2.5 2.5h-8A2.5 2.5 0 0 1 4 18v-8a2.5 2.5 0 0 1 2.5-2.5h4" />
    </Icon>
  );
}

// --- how to reach an operator (operator pages) ---------------------------------------------------

export function PhoneIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8.2 4H5.5A1.5 1.5 0 0 0 4 5.6 15.6 15.6 0 0 0 18.4 20a1.5 1.5 0 0 0 1.6-1.5v-2.7l-4-1.6-1.9 2a12.6 12.6 0 0 1-6.3-6.3l2-1.9L8.2 4Z" />
    </Icon>
  );
}

export function MailIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" fill={props.accent} />
      <path d="m4 7.5 8 6 8-6" />
    </Icon>
  );
}

// --- what a pill does (PillLink) -----------------------------------------------------------------

export function SearchIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" fill={fill(props.accent)} />
      <path d="m15.4 15.4 5.1 5.1" />
    </Icon>
  );
}

export function FilterIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 7.5h17M3.5 16.5h17" />
      <circle cx="15.5" cy="7.5" r="2.8" fill={fill(props.accent)} />
      <circle cx="8.5" cy="16.5" r="2.8" fill={fill(props.accent)} />
    </Icon>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" fill={fill(props.accent)} />
      <path d="M12 8v8M8 12h8" />
    </Icon>
  );
}

export function PencilIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m4 20 1-4.5L16 4.5a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19 4 20Z" fill={fill(props.accent)} />
      <path d="m13.5 7 3.5 3.5" />
    </Icon>
  );
}

export function HelpIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" fill={fill(props.accent)} />
      <path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2.9-1.2 1.7M12 16.5v.1" />
    </Icon>
  );
}

export function PhotosIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="15.5" cy="9.3" r="1.8" fill={fill(props.accent)} />
      <path d="m3.8 16.5 4.7-4.7 7.4 7.4M13.6 16.9l2.4-2.4 4.3 3.7" />
    </Icon>
  );
}
