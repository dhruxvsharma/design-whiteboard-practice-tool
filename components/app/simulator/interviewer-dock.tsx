"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MessageSquare, Settings2, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSprings } from "@/components/surface";
import type { Attempt } from "@/lib/attempt";
import type { Challenge } from "@/lib/challenges";
import { tween } from "@/lib/motion";
import { useSpeechOutput } from "@/lib/speech";
import { AskBox } from "./ask-box";
import { useInterviewer } from "./use-interviewer";
import { VoiceSettings } from "./voice-settings";

/**
 * The interviewer while you work: a floating button that opens a chat panel
 * (type or speak, and hear answers read aloud). It shares the Attempt's
 * conversation with the Clarify stage, so a question asked while sketching is
 * the same as one asked earlier, like asking a real interviewer mid-whiteboard.
 */
export function InterviewerDock({
  challenge,
  attempt,
  locked,
  open,
  onToggle,
}: {
  challenge: Challenge;
  attempt: Attempt;
  locked: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const { ask, pending, error, clearError } = useInterviewer(challenge, attempt, locked);
  const springs = useSprings();
  const reduced = useReducedMotion();
  const out = useSpeechOutput();
  const [settings, setSettings] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "end" });
  }, [open, attempt.qa.length, pending, reduced]);

  // Escape closes the panel when focus is inside it (the canvas keeps its own Escape).
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onToggle();
    }
  };

  return (
    <div className="relative">
      <AnimatePresence>
        {open && (
          <motion.section
            id="interviewer-panel"
            aria-label="Interviewer chat"
            onKeyDown={onKeyDown}
            className="shadow-float absolute bottom-full right-0 mb-3 flex max-h-[min(36rem,72svh)] w-[min(25rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-card bg-paper-raised"
            style={{ transformOrigin: "100% 100%" }}
            initial={{ opacity: 0, y: reduced ? 0 : 10, scale: reduced ? 1 : 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: tween.fast }}
            transition={{ default: springs.snap, opacity: tween.base }}
          >
            <header className="flex items-center justify-between border-b border-hairline px-4 py-3">
              <div>
                <h2 className="app-h">Interviewer (AI)</h2>
                <p className="app-small text-ink-2">Answers like a real interviewer</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-expanded={settings}
                  aria-label="Voice settings"
                  title="Voice settings"
                  onClick={() => setSettings((s) => !s)}
                  className={`grid size-10 place-items-center rounded-full hover:bg-paper-sunk ${settings ? "bg-paper-sunk" : ""}`}
                >
                  <Settings2 size={18} strokeWidth={1.5} aria-hidden />
                </button>
                <button type="button" aria-label="Close interviewer chat" onClick={onToggle} className="grid size-10 place-items-center rounded-full hover:bg-paper-sunk">
                  <X size={18} strokeWidth={1.5} aria-hidden />
                </button>
              </div>
            </header>

            {settings && (
              <div className="border-b border-hairline bg-paper px-4 py-4">
                <VoiceSettings />
              </div>
            )}

            <div className="min-h-[7rem] flex-1 overflow-y-auto px-4 py-4">
              {attempt.qa.length === 0 ? (
                <p className="app-small text-ink-2">
                  Ask what you would ask in a real round while you work: who the user is, what is fixed, what success looks like. Tap the microphone to talk.
                </p>
              ) : (
                <ol className="grid gap-4" aria-label="Conversation" aria-live="polite">
                  {attempt.qa.map((t) => (
                    <li key={t.id}>
                      <p className="app-small font-medium text-ink-2">You</p>
                      <p className="app-body mt-0.5">{t.q}</p>
                      <div className="mt-2 rounded-panel border border-hairline bg-paper p-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="app-body">{t.a}</p>
                          {out.supported && (
                            <button type="button" aria-label="Read this answer aloud" title="Read aloud" onClick={() => out.speak(t.a)} className="-mr-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-paper-sunk hover:text-ink">
                              <Volume2 size={17} strokeWidth={1.5} aria-hidden />
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
              <div ref={end} />
            </div>

            <div className="border-t border-hairline px-4 py-3">
              <AskBox id="dock-ask" ask={ask} pending={pending} error={error} locked={locked} compact onClearError={clearError} />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        aria-expanded={open}
        aria-controls="interviewer-panel"
        aria-label={open ? "Close interviewer chat" : "Ask the interviewer"}
        title={open ? "Close interviewer chat" : "Ask the interviewer"}
        onClick={onToggle}
        className="shadow-float relative inline-flex h-12 items-center gap-2 rounded-pill bg-ink px-4 text-[15px] font-medium text-paper md:px-5"
      >
        {pending && !open && !reduced && (
          <motion.span aria-hidden className="absolute inset-0 rounded-pill border-2 border-ink" animate={{ scale: [1, 1.18], opacity: [0.5, 0] }} transition={{ duration: 1.1, repeat: Infinity }} />
        )}
        <MessageSquare size={18} strokeWidth={1.5} aria-hidden />
        <span className="hidden md:inline">Ask interviewer</span>
        {attempt.qa.length > 0 && (
          <span className="tabular grid min-w-6 place-items-center rounded-full bg-paper px-1.5 text-[12px] font-semibold text-ink" aria-hidden>
            {attempt.qa.length}
          </span>
        )}
      </button>
    </div>
  );
}
