"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Clock, Layers, ListOrdered, MessageSquare, Radar, Scale, Scissors, Search, Undo2, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/button";
import { PickStep, SliderStep, SortStep } from "@/components/app/lesson-apply";
import { useSprings } from "@/components/surface";
import { useHydrated } from "@/lib/attempt";
import { drills } from "@/lib/drills";
import { lessonStore, type LessonProgress } from "@/lib/lesson-store";
import type { Lesson } from "@/lib/lessons";
import { tween } from "@/lib/motion";
import { skillName } from "@/lib/skills";

const icons = {
  search: Search,
  users: Users,
  scale: Scale,
  undo: Undo2,
  layers: Layers,
  clock: Clock,
  scissors: Scissors,
  list: ListOrdered,
  radar: Radar,
  message: MessageSquare,
} as const;

const SCREENS = 5;

/**
 * Lesson player (LRN-05, immersive): scenario, choice, reveal, apply, takeaway.
 * One idea per screen, no scrolling, progress always visible, autosaves.
 */
export function LessonPlayer({
  lesson,
  embedded = false,
  onComplete,
  completeLabel = "Continue",
}: {
  lesson: Lesson;
  /** Inside the Daily Set: no close button, and the takeaway moves to the next step */
  embedded?: boolean;
  onComplete?: (progress: LessonProgress) => void;
  completeLabel?: string;
}) {
  const hydrated = useHydrated();
  const all = lessonStore.use();
  const router = useRouter();
  const springs = useSprings();
  const reduced = useReducedMotion();

  if (!hydrated) return <div className="h-svh" />;

  const progress: LessonProgress = all[lesson.slug] ?? { screen: 0, startedAt: 0 };
  const screen = progress.screen;
  const Icon = icons[lesson.icon];
  const drill = drills.find((d) => d.skills.includes(lesson.skills[0]));

  function save(patch: Partial<LessonProgress>) {
    lessonStore.set((s) => ({
      ...s,
      [lesson.slug]: { ...(s[lesson.slug] ?? { screen: 0, startedAt: Date.now() }), ...patch },
    }));
  }

  /** Leave the lesson. A finished lesson resets so it can be replayed. */
  function leave(href?: string) {
    if (screen === SCREENS - 1) {
      save({ screen: 0, choice: undefined, placed: undefined, picked: undefined, value: undefined, checked: undefined });
    }
    if (href) router.push(href);
    else if (window.history.length > 1) router.back();
    else router.push("/learn/lessons");
  }

  const chosen = lesson.options.find((o) => o.id === progress.choice);
  const applyReady =
    lesson.apply.kind === "pick" ? progress.picked !== undefined : Boolean(progress.checked);

  const next = (to: number) =>
    save({
      screen: to,
      startedAt: progress.startedAt || Date.now(),
      ...(to === SCREENS - 1 ? { completedAt: progress.completedAt ?? Date.now() } : {}),
    });

  return (
    <div className={`flex ${embedded ? "h-[calc(100svh-4.5rem)]" : "h-svh"} flex-col overflow-hidden bg-paper`}>
      <header className="mx-auto flex w-full max-w-[35rem] items-center gap-3 px-4 pt-4">
        {embedded ? (
          <span className="w-2 shrink-0" aria-hidden />
        ) : (
          <button
            type="button"
            aria-label="Close lesson"
            onClick={() => leave()}
            className="grid size-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-paper-sunk hover:text-ink"
          >
            <X size={22} strokeWidth={1.5} aria-hidden />
          </button>
        )}
        <div
          className="grid flex-1 grid-cols-5 gap-1.5"
          role="progressbar"
          aria-label="Lesson progress"
          aria-valuemin={1}
          aria-valuemax={SCREENS}
          aria-valuenow={screen + 1}
          aria-valuetext={`Screen ${screen + 1} of ${SCREENS}`}
        >
          {Array.from({ length: SCREENS }).map((_, i) => (
            <div key={i} className="h-1.5 overflow-hidden rounded-full bg-hairline-strong">
              <motion.div
                className="h-full origin-left rounded-full bg-ink"
                animate={{ scaleX: i <= screen ? 1 : 0 }}
                initial={false}
                transition={springs.soft}
              />
            </div>
          ))}
        </div>
        <span className="app-small w-11 shrink-0 text-right text-ink-2" aria-hidden>
          {screen + 1}/{SCREENS}
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-[35rem] flex-1 flex-col justify-center overflow-hidden px-6 pb-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={screen}
            initial={{ opacity: 0, x: reduced ? 0 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, transition: tween.fast }}
            transition={{ default: springs.soft, opacity: tween.base }}
          >
            {screen === 0 && (
              <div>
                <div className="grid-paper grid size-24 place-items-center rounded-[28px] border border-hairline">
                  <Icon size={40} strokeWidth={1.25} aria-hidden />
                </div>
                <p className="app-small mt-6 text-ink-2">
                  {[...new Set([lesson.concept, skillName(lesson.skills[0])])].join(" · ")} · about {lesson.minutes} min
                </p>
                <h1 className="mt-2 font-serif text-[34px] leading-[1.15]">{lesson.scenario}</h1>
                <div className="mt-8">
                  <Button size="lg" onClick={() => next(1)}>
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {screen === 1 && (
              <div>
                <h1 className="font-serif text-[34px] leading-[1.15]">{lesson.choicePrompt}</h1>
                <ul className="mt-6 grid gap-3">
                  {lesson.options.map((o) => (
                    <li key={o.id}>
                      <motion.button
                        type="button"
                        whileTap={reduced ? undefined : { scale: 0.98 }}
                        transition={springs.press}
                        onClick={() => save({ choice: o.id, screen: 2 })}
                        className="app-body w-full rounded-panel border border-hairline bg-paper-raised p-5 text-left font-medium lift"
                      >
                        {o.label}
                      </motion.button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {screen === 2 && chosen && (
              <div>
                <p className="app-small text-ink-2">You chose: {chosen.label}</p>
                <p className="app-micro mt-4 inline-block rounded-pill bg-paper-sunk px-3 py-1">{lesson.concept}</p>
                <p className="mt-3 font-serif text-[30px] leading-[1.2]">{chosen.reveal}</p>
                <div className="mt-8">
                  <Button size="lg" onClick={() => next(3)}>
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {screen === 3 && (
              <div>
                {lesson.apply.kind === "sort" && <SortStep apply={lesson.apply} progress={progress} save={save} />}
                {lesson.apply.kind === "pick" && <PickStep apply={lesson.apply} progress={progress} save={save} />}
                {lesson.apply.kind === "slider" && <SliderStep apply={lesson.apply} progress={progress} save={save} />}
                <div className="mt-2">
                  <Button size="lg" disabled={!applyReady} onClick={() => next(4)}>
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {screen === 4 && (
              <div>
                <p className="app-micro inline-block rounded-pill bg-paper-sunk px-3 py-1">{lesson.concept}</p>
                <p className="mt-4 font-serif text-[36px] leading-[1.15]">{lesson.takeaway}</p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {embedded && (
                    <Button
                      size="lg"
                      onClick={() => {
                        const finished = progress;
                        save({ screen: 0, choice: undefined, placed: undefined, picked: undefined, value: undefined, checked: undefined });
                        onComplete?.(finished);
                      }}
                    >
                      {completeLabel}
                    </Button>
                  )}
                  {!embedded && drill && (
                    <Button size="lg" onClick={() => leave(`/learn/drills/${drill.slug}`)}>
                      Practice a Drill
                    </Button>
                  )}
                  {!embedded && (
                    <Button size="lg" variant={drill ? "text" : "primary"} onClick={() => leave("/learn")}>
                      Back to Learn
                    </Button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
