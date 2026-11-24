"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ChartNoAxesColumn, Flame, GraduationCap, House, Target } from "lucide-react";
import { useId } from "react";
import { useSprings } from "@/components/surface";
import { STEPS } from "@/lib/daily-set";
import { useDailyState } from "@/lib/daily-set-store";
import { onboardingStore } from "@/lib/onboarding-store";
import { planStore } from "@/lib/plan";
import { firstName } from "@/lib/today";

type SubItem = { href: string; label: string; exact?: boolean };

/** Primary navigation (IA 6.1): Today, Learn, Challenges, Progress. Section names are fixed. */
const items: { href: string; label: string; Icon: typeof House; sub?: SubItem[] }[] = [
  { href: "/today", label: "Today", Icon: House },
  {
    href: "/learn",
    label: "Learn",
    Icon: GraduationCap,
    sub: [
      { href: "/learn", label: "Skill path", exact: true },
      { href: "/learn/lessons", label: "Lessons" },
      { href: "/learn/drills", label: "Drills" },
    ],
  },
  { href: "/challenges", label: "Challenges", Icon: Target },
  {
    href: "/progress",
    label: "Progress",
    Icon: ChartNoAxesColumn,
    sub: [
      { href: "/progress", label: "Overview", exact: true },
      { href: "/progress/skills", label: "Skills" },
      { href: "/progress/decisions", label: "Decisions" },
      { href: "/progress/journal", label: "Journal" },
      { href: "/progress/history", label: "History" },
    ],
  },
];

const isOn = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + "/");

/** Streak indicator (IA 6.2): the count and today's Daily Set progress. Taps through to Today. */
function NavStreak() {
  const { ready, record, streak } = useDailyState();
  if (!ready) return <div className="h-[5.25rem]" aria-hidden />;
  const step = streak.doneToday ? STEPS : (record?.step ?? 0);
  const label = streak.count > 0 ? `${streak.count} day streak` : "No streak yet";
  const progress = streak.doneToday ? "Daily Set complete" : `Daily Set ${step} of ${STEPS}`;
  return (
    <Link
      href="/today"
      aria-label={`${label}. ${progress}.${streak.freezes > 0 ? ` ${streak.freezes} freeze${streak.freezes === 1 ? "" : "s"} available.` : ""}`}
      className="group block rounded-panel border border-hairline bg-paper-raised p-3 transition-colors hover:border-hairline-strong"
    >
      <span className="flex items-center gap-3">
        <span className={`grid size-9 shrink-0 place-items-center rounded-full ${streak.count > 0 ? "bg-ink text-paper" : "bg-paper-sunk text-ink-2"}`}>
          <Flame size={17} strokeWidth={1.5} className="flame-lean" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="app-body block font-medium leading-tight">{label}</span>
          <span className="app-small block leading-tight text-ink-2">{progress}</span>
        </span>
      </span>
      <span className="mt-3 grid grid-cols-4 gap-1" aria-hidden>
        {Array.from({ length: STEPS }).map((_, i) => (
          <span key={i} className={`h-1 rounded-full transition-colors ${i < step ? "bg-ink" : "bg-hairline-strong"}`} />
        ))}
      </span>
    </Link>
  );
}

export function AppNav() {
  const pathname = usePathname();
  const springs = useSprings();
  const id = useId();
  const onboarding = onboardingStore.use();
  const plan = planStore.use();
  const name = firstName(onboarding.name);
  const accountOn = pathname.startsWith("/account");

  return (
    <>
      {/* Desktop: left sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-hairline bg-paper px-4 py-6 md:flex">
        <Link href="/" className="px-3 font-serif text-[26px] leading-none">
          Decision Gym
        </Link>

        <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
          {items.map(({ href, label, Icon, sub }) => {
            const on = isOn(pathname, href);
            return (
              <motion.div key={href} layout="position" transition={springs.soft}>
                <Link
                  href={href}
                  aria-current={on && !sub ? "page" : undefined}
                  className={`group relative flex h-11 items-center gap-3 rounded-input px-3 text-[15px] font-medium transition-colors ${
                    on ? "text-ink" : "text-ink-2 hover:text-ink"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId={`${id}-side`}
                      transition={springs.soft}
                      className="absolute inset-0 rounded-input border border-hairline bg-paper-raised"
                    />
                  )}
                  <Icon
                    size={20}
                    strokeWidth={on ? 1.75 : 1.5}
                    className="relative transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-110"
                    aria-hidden
                  />
                  <span className="relative">{label}</span>
                </Link>

                <AnimatePresence initial={false}>
                  {on && sub && (
                    <motion.ul
                      key="sub"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ opacity: { duration: 0.2 }, y: springs.soft }}
                      className="ml-[1.4rem] mt-1 grid gap-0.5 border-l border-hairline pl-3"
                    >
                      {sub.map((s) => {
                        const subOn = s.exact ? pathname === s.href : isOn(pathname, s.href);
                        return (
                          <li key={s.href}>
                            <Link
                              href={s.href}
                              aria-current={subOn ? "page" : undefined}
                              className={`flex h-9 items-center gap-2 rounded-input px-2 text-[14px] transition-colors ${
                                subOn ? "font-medium text-ink" : "text-ink-2 hover:text-ink"
                              }`}
                            >
                              <span aria-hidden className={`size-1.5 rounded-full transition-colors ${subOn ? "bg-ink" : "bg-hairline-strong"}`} />
                              {s.label}
                            </Link>
                          </li>
                        );
                      })}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </nav>

        <div className="mt-auto grid gap-3">
          <NavStreak />
          <Link
            href="/account/profile"
            aria-current={accountOn ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-input px-2 py-2 transition-colors ${accountOn ? "bg-paper-sunk" : "hover:bg-paper-sunk"}`}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-paper-sunk text-[14px] font-semibold uppercase text-ink transition-colors group-hover:bg-paper-raised">
              {name ? name[0] : "A"}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-medium leading-tight">{name || "Account"}</span>
              <span className="app-small block leading-tight text-ink-2">{plan === "paid" ? "Paid plan" : "Free plan"}</span>
            </span>
          </Link>
        </div>
      </aside>

      {/* Mobile: bottom tabs */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-hairline bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {items.map(({ href, label, Icon }) => {
          const on = isOn(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={`relative flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[12px] font-medium ${on ? "text-ink" : "text-ink-2"}`}
            >
              {on && (
                <motion.span layoutId={`${id}-tab`} transition={springs.soft} className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-ink" />
              )}
              <Icon size={22} strokeWidth={on ? 2 : 1.5} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
