"use client";

import Link from "next/link";

const STEPS = ["Goal", "Diagnostic", "Results", "Start"];

/** Shared frame for the four onboarding screens (IA 7.2): wordmark and a step indicator. */
export function OnboardingFrame({ step, children, wide = false }: { step: 1 | 2 | 3 | 4; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-svh bg-paper">
      <header className="mx-auto flex max-w-[40rem] items-center justify-between px-6 pt-6">
        <Link href="/" className="font-serif text-[24px] leading-none">Decision Gym</Link>
        <ol className="flex items-center gap-2" aria-label="Onboarding steps">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i + 1 === step ? "step" : undefined} className="flex items-center gap-2">
              <span className={`h-1.5 w-8 rounded-full ${i + 1 <= step ? "bg-ink" : "bg-hairline-strong"}`} />
              <span className="sr-only-text">{s}{i + 1 === step ? " (current step)" : ""}</span>
            </li>
          ))}
        </ol>
      </header>
      <main className={`mx-auto px-6 pb-20 pt-12 md:pt-16 ${wide ? "max-w-[44rem]" : "max-w-[40rem]"}`}>{children}</main>
    </div>
  );
}
