"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useSyncExternalStore, useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/app/dialog";
import { useSprings } from "@/components/surface";
import { useNow } from "@/hooks/use-now";
import {
  formatClock,
  remainingMs,
  updateAttempt,
  useAttempt,
  useHydrated,
  type Attempt,
} from "@/lib/attempt";
import { stages, type Challenge } from "@/lib/challenges";
import { tween } from "@/lib/motion";
import { HintsPanel } from "./hints-panel";
import { InterviewerDock } from "./interviewer-dock";
import { StageAssumptions } from "./stage-assumptions";
import { StageBrief } from "./stage-brief";
import { StageClarify } from "./stage-clarify";
import { StageSketch } from "./stage-sketch";
import { StageSubmit } from "./stage-submit";
import { StageWriteup } from "./stage-writeup";
import { Timer } from "./timer";

function useOnline() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => {
        window.removeEventListener("online", cb);
        window.removeEventListener("offline", cb);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

export function Simulator({ challenge, attemptId }: { challenge: Challenge; attemptId: string }) {
  const hydrated = useHydrated();
  const attempt = useAttempt(attemptId);
  const router = useRouter();

  useEffect(() => {
    if (attempt?.status === "submitted") {
      router.replace(`/challenges/${challenge.slug}/attempts/${attemptId}/critique`);
    }
  }, [attempt?.status, router, challenge.slug, attemptId]);

  if (!hydrated) {
    return <p className="app-body p-10 text-ink-2">Loading your Attempt</p>;
  }
  if (!attempt || attempt.challengeSlug !== challenge.slug) {
    return (
      <div className="mx-auto max-w-[32rem] px-6 py-24">
        <h1 className="app-title">We could not find this Attempt</h1>
        <p className="app-body mt-3 text-ink-2">
          Attempts are saved on the device where you started them. Start a new one to keep going.
        </p>
        <div className="mt-8">
          <Button href={`/challenges/${challenge.slug}`}>Start Challenge</Button>
        </div>
      </div>
    );
  }
  if (attempt.status === "submitted") {
    return <p className="app-body p-10 text-ink-2">Opening your Attempt</p>;
  }
  return <Round challenge={challenge} attempt={attempt} />;
}

function Round({ challenge, attempt }: { challenge: Challenge; attempt: Attempt }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const springs = useSprings();
  const reduced = useReducedMotion();
  const online = useOnline();
  const [leaving, setLeaving] = useState(false);
  const [dock, setDock] = useState<"hints" | "chat" | null>(null);
  const [sketchFocus, setSketchFocus] = useState(false);
  const pillId = useId();

  const started = Boolean(attempt.startedAt);
  const now = useNow(started);
  const remaining = remainingMs(attempt, challenge, now);
  const locked = attempt.mode === "interview" && Boolean(attempt.timeUp);

  const raw = Number(params.get("stage"));
  const requested = Number.isInteger(raw) && raw >= 1 && raw <= 6 ? raw : attempt.stage;
  const stage = !started ? 1 : locked ? 6 : requested;

  function go(n: number) {
    if (locked) return;
    updateAttempt(attempt.id, { stage: n });
    router.replace(`${pathname}?stage=${n}`, { scroll: false });
  }

  // Interview mode is strict: when the clock runs out, work locks and we move to submit.
  useEffect(() => {
    if (attempt.mode === "interview" && started && remaining <= 0 && !attempt.timeUp) {
      updateAttempt(attempt.id, { timeUp: true, stage: 6 });
      router.replace(`${pathname}?stage=6`, { scroll: false });
    }
  }, [attempt.mode, attempt.timeUp, attempt.id, started, remaining, router, pathname]);

  // Keep the URL in step with the resolved stage (refresh and resume return here).
  useEffect(() => {
    if (params.get("stage") !== String(stage)) {
      router.replace(`${pathname}?stage=${stage}`, { scroll: false });
    }
  }, [params, stage, router, pathname]);

  // A new stage starts at the top of the page.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [stage]);

  const wide = stage === 4;
  const next = stages[stage]; // the stage after this one (index = stage number)
  const prev = stages[stage - 2];

  return (
    <div className="min-h-svh">
      <header className="sticky top-0 z-30 border-b border-hairline bg-paper/90 backdrop-blur" {...(sketchFocus ? { inert: true } : {})}>
        <div className="mx-auto grid max-w-[72rem] grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-3 md:px-6">
          <button
            type="button"
            aria-label="Leave Attempt"
            onClick={() => setLeaving(true)}
            className="grid size-11 place-items-center rounded-full text-ink-2 hover:bg-paper-sunk hover:text-ink"
          >
            <X size={22} strokeWidth={1.5} aria-hidden />
          </button>

          <nav aria-label="Stages" className="flex justify-center">
            <p className="app-small md:hidden">
              Stage {stage} of 6 · <span className="font-medium">{stages[stage - 1].name}</span>
            </p>
            <ol className="hidden items-center gap-1 md:flex">
              {stages.map((s) => {
                const current = s.n === stage;
                const reachable = started && !locked;
                return (
                  <li key={s.n}>
                    <button
                      type="button"
                      aria-current={current ? "step" : undefined}
                      disabled={!reachable && !current}
                      onClick={() => go(s.n)}
                      className={`relative rounded-pill px-4 py-2 text-[14px] font-medium transition-colors duration-150 ${
                        current
                          ? "text-paper"
                          : reachable
                            ? "text-ink-2 hover:text-ink"
                            : "text-ink-3"
                      }`}
                    >
                      {current && (
                        <motion.span
                          layoutId={`${pillId}-stage`}
                          transition={springs.soft}
                          className="absolute inset-0 rounded-pill bg-ink"
                        />
                      )}
                      <span className="relative">
                        <span className="tabular mr-1.5 opacity-60">{s.n}</span>
                        {s.name}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="flex items-center gap-5">
            <p className="app-micro hidden text-ink-2 lg:block" aria-live="off">
              {online ? "Saved on this device" : "Offline. Saved on this device"}
            </p>
            <Timer attempt={attempt} challenge={challenge} now={now} />
          </div>
        </div>
      </header>

      <main className={`mx-auto w-full px-6 pb-32 pt-10 md:pt-14 ${wide ? "max-w-[72rem]" : "max-w-[40rem]"}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={stage}
            initial={{ opacity: 0, x: reduced ? 0 : 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, transition: tween.fast }}
            transition={{ default: springs.soft, opacity: tween.base }}
          >
            {stage === 1 && <StageBrief challenge={challenge} attempt={attempt} go={go} />}
            {stage === 2 && <StageClarify challenge={challenge} attempt={attempt} locked={locked} />}
            {stage === 3 && <StageAssumptions attempt={attempt} locked={locked} />}
            {stage === 4 && (
              <StageSketch
                attempt={attempt}
                locked={locked}
                clock={started ? formatClock(remaining) : ""}
                clockLabel={attempt.mode === "interview" ? "Interview mode" : "Practice mode"}
                onFocusChange={setSketchFocus}
              />
            )}
            {stage === 5 && <StageWriteup attempt={attempt} locked={locked} />}
            {stage === 6 && <StageSubmit challenge={challenge} attempt={attempt} locked={locked} />}

            {stage > 1 && stage < 6 && (
              <div className="mt-12 flex flex-wrap items-center gap-3" hidden={sketchFocus}>
                <Button variant="text" aria-label={`Back to ${prev.name}`} onClick={() => go(stage - 1)}>
                  Back
                </Button>
                <Button onClick={() => go(stage + 1)}>Continue to {next.name}</Button>
              </div>
            )}
            {stage === 6 && !locked && (
              <div className="mt-6">
                <Button variant="text" aria-label="Back to Write-up" onClick={() => go(5)}>
                  Back
                </Button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <div className="fixed bottom-5 right-5 z-[50] flex items-end gap-3">
        <HintsPanel attempt={attempt} stage={stage} open={dock === "hints"} onToggle={() => setDock((d) => (d === "hints" ? null : "hints"))} />
        {started && stage >= 3 && (
          <InterviewerDock challenge={challenge} attempt={attempt} locked={locked} open={dock === "chat"} onToggle={() => setDock((d) => (d === "chat" ? null : "chat"))} />
        )}
      </div>

      <Dialog open={leaving} onClose={() => setLeaving(false)} title="Leave this Attempt?">
        <p className="app-body mt-2 text-ink-2">
          Your work is saved and the Attempt stays In progress.{" "}
          {attempt.mode === "interview" && started
            ? "In Interview mode the clock keeps running while you are away."
            : "You can pick it up from Today or Challenges."}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setLeaving(false)}>
            Keep working
          </Button>
          <Link
            href="/challenges?tab=in-progress"
            className="inline-flex h-11 items-center rounded-pill bg-ink px-5 text-[15px] font-medium text-paper"
          >
            Leave
          </Link>
        </div>
      </Dialog>
    </div>
  );
}
