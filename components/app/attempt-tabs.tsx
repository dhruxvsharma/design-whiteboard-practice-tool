"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Attempt results navigation (IA 6.3). */
export function AttemptTabs({ slug, id }: { slug: string; id: string }) {
  const pathname = usePathname();
  const base = `/challenges/${slug}/attempts/${id}`;
  const tabs = [
    { href: `${base}/critique`, label: "Critique" },
    { href: `${base}/perspectives`, label: "Perspectives" },
    { href: `${base}/compare`, label: "Compare" },
    { href: `${base}/report`, label: "Session Report" },
  ];
  return (
    <nav aria-label="Attempt results" className="mt-6 flex gap-1 overflow-x-auto border-b border-hairline">
      {tabs.map((t) => {
        const on = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-[15px] font-medium ${
              on ? "border-ink text-ink" : "border-transparent text-ink-2 hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
