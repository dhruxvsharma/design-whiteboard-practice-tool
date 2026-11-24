"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useId } from "react";
import { useSprings } from "@/components/surface";

/** Sibling tabs inside a section (IA 6.3). Switching tabs replaces, it does not stack history. */
export function SectionTabs({
  label,
  tabs,
  exact = [],
}: {
  label: string;
  tabs: { href: string; label: string }[];
  /** hrefs that only match their exact path (group roots) */
  exact?: string[];
}) {
  const pathname = usePathname();
  const springs = useSprings();
  const id = useId();
  // The most specific matching tab wins.
  const active = [...tabs]
    .filter((t) => (exact.includes(t.href) ? pathname === t.href : pathname === t.href || pathname.startsWith(t.href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1 py-1">
      <div className="inline-flex gap-1 rounded-pill border border-hairline bg-paper-sunk p-1">
        {tabs.map((t) => {
          const on = active === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              replace
              aria-current={on ? "page" : undefined}
              className={`relative whitespace-nowrap rounded-pill px-4 py-2 text-[15px] font-medium transition-colors ${on ? "text-ink" : "text-ink-2 hover:text-ink"}`}
            >
              {on && (
                <motion.span
                  layoutId={`${id}-tab`}
                  transition={springs.soft}
                  className="absolute inset-0 rounded-pill border border-hairline bg-paper-raised"
                />
              )}
              <span className="relative">{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
