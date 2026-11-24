"use client";

import { motion, useReducedMotion } from "motion/react";
import { DotMatrix } from "@/components/dot-matrix";
import { useSprings } from "@/components/surface";
import { tween } from "@/lib/motion";

/** Page title block shared by every section: serif title, one line of context, optional action. */
export function PageHeader({
  title,
  description,
  aside,
  as: As = "h1",
}: {
  title: string;
  description?: string;
  aside?: React.ReactNode;
  as?: "h1" | "h2";
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div>
        <As className="app-title text-[40px]">{title}</As>
        {description && <p className="app-body mt-2 max-w-[36rem] text-ink-2">{description}</p>}
      </div>
      {aside}
    </div>
  );
}

/** Settles an item in when its page opens. `i` staggers by 45ms, capped so long lists stay quick. */
export function Rise({ i = 0, className, children }: { i?: number; className?: string; children: React.ReactNode }) {
  const springs = useSprings();
  const reduced = useReducedMotion();
  const delay = Math.min(i, 8) * 0.045;
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ opacity: { ...tween.base, delay }, y: { ...springs.soft, delay } }}
    >
      {children}
    </motion.div>
  );
}

export function Pill({ children, tone = "line" }: { children: React.ReactNode; tone?: "line" | "ink" | "soft" }) {
  const t = {
    line: "border border-hairline-strong text-ink-2",
    ink: "bg-ink text-paper",
    soft: "bg-paper-sunk text-ink-2",
  }[tone];
  return <span className={`app-micro shrink-0 rounded-pill px-2.5 py-0.5 ${t}`}>{children}</span>;
}

/** A labelled filter. Same native select underneath, so keyboard and screen readers are unchanged. */
export function FilterSelect({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="app-small block text-ink-2">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`app-body mt-1 h-11 rounded-pill border bg-paper-raised px-4 transition-colors focus:border-ink ${value ? "border-ink" : "border-hairline-strong hover:border-ink"}`}
      >
        {children}
      </select>
    </div>
  );
}

/** The square icon tile on a row or card. It turns solid ink when the row is hovered, with the dot matrix shimmering in it. */
export function IconTile({ size = "size-11", children }: { size?: string; children: React.ReactNode }) {
  return (
    <span
      className={`relative isolate grid shrink-0 place-items-center overflow-hidden rounded-input bg-paper-sunk text-ink transition-colors group-hover:bg-ink group-hover:text-paper ${size}`}
    >
      <DotMatrix tone="light" cell={3} radius={46} trigger=".group" />
      {children}
    </span>
  );
}
