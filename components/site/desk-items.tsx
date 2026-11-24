import type { ComponentType } from "react";

/**
 * The objects on the mat (docs/design.md 9.3). Every fact is one sentence,
 * 14 words or fewer, and must stay true to the PRD.
 * Sizes are in em; the desk layer sets font-size from --desk-scale.
 */
export type DeskItemDef = {
  id: string;
  label: string;
  fact?: string;
  w: number;
  h: number;
  radius: string;
  rest: number;
  /** Tailwind position classes (literal strings so Tailwind can see them) */
  pos: string;
  note?: "top" | "bottom" | "left" | "right";
  /** Irregular shapes draw their own shadow and skip the lift layer */
  irregular?: boolean;
  Art: ComponentType;
};

function Sticky() {
  return (
    <div
      className="h-full w-full p-[1.1em] text-[1.05em] font-medium leading-snug text-ink"
      style={{
        background: "var(--obj-sticky)",
        backgroundImage:
          "linear-gradient(135deg, transparent 62%, rgba(0,0,0,.07))",
      }}
    >
      Clarify before you sketch.
    </div>
  );
}

function Timer() {
  return (
    <div className="flex h-full w-full flex-col justify-between bg-paper-raised p-[1em]">
      <div className="flex items-center gap-[.5em] whitespace-nowrap text-[1em] font-medium text-ink-2">
        <span
          className="size-[.55em] rounded-full"
          style={{ background: "var(--obj-label)" }}
        />
        Interview mode
      </div>
      <div className="tabular font-serif text-[2.5em] leading-none text-ink">
        30:00
      </div>
    </div>
  );
}

function AB() {
  return (
    <div className="grid h-full w-full grid-cols-2 divide-x divide-hairline bg-paper-raised">
      <div className="grid place-items-center font-serif text-[2.6em] text-ink">
        A
      </div>
      <div className="grid place-items-center font-serif text-[2.6em] text-ink">
        B
      </div>
    </div>
  );
}

function Levels() {
  const tags = [
    { t: "Junior", top: 0, left: 0.2, r: -5 },
    { t: "Mid", top: 2.5, left: 1.6, r: 3 },
    { t: "Senior", top: 5, left: 0, r: -2 },
    { t: "Lead", top: 7.5, left: 1.9, r: 6 },
  ];
  return (
    <div className="relative h-full w-full">
      {tags.map((g) => (
        <span
          key={g.t}
          className="absolute rounded-pill border border-hairline bg-paper-raised px-[1em] py-[.4em] text-[1em] font-medium text-ink"
          style={{
            top: `${g.top}em`,
            left: `${g.left}em`,
            transform: `rotate(${g.r}deg)`,
            boxShadow:
              "2px 3px 4px rgba(0,0,0,.2), 6px 10px 14px rgba(0,0,0,.14)",
          }}
        >
          {g.t}
        </span>
      ))}
    </div>
  );
}

function Stamp() {
  return (
    <div
      className="grid h-full w-full place-items-center bg-paper-raised"
      style={{ borderRadius: "50%" }}
    >
      <div
        className="grid size-[84%] place-items-center rounded-full text-center text-[.9em] font-semibold leading-tight"
        style={{
          border: "3px solid var(--obj-label)",
          color: "var(--obj-label)",
        }}
      >
        Reasoning
        <br />
        scored
      </div>
    </div>
  );
}

function Sketch() {
  return (
    <svg
      viewBox="0 0 100 75"
      className="h-full w-full bg-paper-raised p-[.8em]"
      fill="none"
      stroke="var(--ink-3)"
      strokeWidth="1.4"
      strokeLinecap="round"
      aria-hidden
    >
      <rect x="8" y="8" width="38" height="58" rx="5" />
      <path d="M14 20h26M14 28h26M14 36h16" />
      <rect x="14" y="46" width="26" height="12" rx="6" />
      <path d="M54 22l8-6M58 34h30M58 44h22M58 54h30" />
      <path d="M58 16c10-6 22 4 30 0" />
    </svg>
  );
}

function Clip() {
  return (
    <svg
      viewBox="0 0 45 60"
      className="h-full w-full overflow-visible"
      aria-hidden
    >
      <path d="M4 22h37l-4 36H8z" fill="var(--obj-clip)" />
      <path d="M4 22h37" stroke="#e8c27a" strokeWidth="5" />
      <path
        d="M10 22C6 6 14 2 16 12M35 22C39 6 31 2 29 12"
        stroke="#b9bcc2"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Tape() {
  return (
    <div
      className="h-full w-full"
      style={{
        background: "color-mix(in srgb, var(--obj-tape) 88%, transparent)",
        clipPath:
          "polygon(0 0,2% 25%,0 50%,2% 75%,0 100%,100% 100%,98% 75%,100% 50%,98% 25%,100% 0)",
      }}
    />
  );
}

export const deskItems: DeskItemDef[] = [
  {
    id: "sticky",
    label: "Sticky note",
    fact: "The interviewer answers like a real colleague, so ask good questions.",
    w: 9,
    h: 9,
    radius: "3px",
    rest: -8,
    pos: "left-[4%] top-[14%] md:left-[5%] md:top-[20%]",
    note: "bottom",
    Art: Sticky,
  },
  {
    id: "timer",
    label: "Timer tag",
    fact: "Interview mode runs 30 to 45 minutes with a strict timer and no hints.",
    w: 11,
    h: 6.6,
    radius: "14px",
    rest: 6,
    pos: "left-[5%] top-[81%] md:left-[11%] md:top-[62%]",
    note: "top",
    Art: Timer,
  },
  {
    id: "ab",
    label: "Two options card",
    fact: "No correct answer. Each option optimizes for something and gives up something.",
    w: 10,
    h: 7,
    radius: "10px",
    rest: 5,
    pos: "left-[56%] top-[12%] md:left-[78%] md:top-[18%]",
    note: "bottom",
    Art: AB,
  },
  {
    id: "levels",
    label: "Level tags",
    fact: "See the same problem solved at four levels of seniority.",
    w: 8,
    h: 9.5,
    radius: "0",
    rest: -6,
    pos: "left-[58%] top-[79%] md:left-[83%] md:top-[55%]",
    note: "left",
    irregular: true,
    Art: Levels,
  },
  {
    id: "stamp",
    label: "Critique stamp",
    fact: "Critique scores your reasoning, never your visuals.",
    w: 7,
    h: 7,
    radius: "50%",
    rest: 12,
    pos: "hidden md:block md:left-[66%] md:top-[72%]",
    note: "top",
    Art: Stamp,
  },
  {
    id: "sketch",
    label: "Sketch card",
    fact: "Draw on the canvas or upload a photo of your sketch.",
    w: 10,
    h: 7.5,
    radius: "10px",
    rest: -5,
    pos: "hidden md:block md:left-[27%] md:top-[73%]",
    note: "top",
    Art: Sketch,
  },
  {
    id: "clip",
    label: "Binder clip",
    w: 4.5,
    h: 6,
    radius: "0",
    rest: 20,
    pos: "hidden md:block md:left-[24%] md:top-[13%]",
    irregular: true,
    Art: Clip,
  },
  {
    id: "tape",
    label: "Tape",
    w: 11,
    h: 2.6,
    radius: "0",
    rest: -18,
    pos: "hidden md:block md:-left-[1%] md:top-[46%]",
    irregular: true,
    Art: Tape,
  },
];
