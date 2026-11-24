"use client";

import { motion, useReducedMotion } from "motion/react";
import { Mic, Send, Square } from "lucide-react";
import { useRef, useState } from "react";
import { useSpeechInput, useSpeechOutput, voiceStore } from "@/lib/speech";
import { shouldSpeak } from "@/lib/speech-logic";

/**
 * Where a question is typed or spoken. Tap the microphone to talk; it ends on a
 * pause and, if "send when I stop speaking" is on, goes straight to the
 * interviewer. Enter sends typed text. Answers are read aloud according to the
 * learner's voice settings.
 */
export function AskBox({
  ask,
  pending,
  error,
  locked,
  id,
  compact = false,
  onClearError,
}: {
  ask: (q: string) => Promise<string | null>;
  pending: boolean;
  error: string | null;
  locked: boolean;
  id: string;
  compact?: boolean;
  onClearError: () => void;
}) {
  const [text, setText] = useState("");
  const viaVoice = useRef(false);
  const reduced = useReducedMotion();
  const prefs = voiceStore.use();
  const out = useSpeechOutput();

  async function submit(q: string, spoken: boolean) {
    if (!q.trim() || pending || locked) return;
    const answer = await ask(q);
    if (answer !== null) {
      setText("");
      viaVoice.current = false;
      if (shouldSpeak(prefs.speak, spoken)) out.speak(answer);
    }
  }

  const input = useSpeechInput((heard) => {
    viaVoice.current = true;
    setText(heard);
    if (voiceStore.get().autoSend) void submit(heard, true);
  });

  const shown = input.listening ? input.interim : text;
  const problem = input.error ?? error;

  return (
    <div>
      <div className="flex items-end gap-2">
        <textarea
          id={id}
          rows={compact ? 2 : 2}
          value={shown}
          disabled={locked}
          readOnly={input.listening}
          placeholder={input.listening ? "Listening" : undefined}
          aria-label="Your question for the interviewer"
          onChange={(e) => {
            setText(e.target.value);
            viaVoice.current = false;
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void submit(text, viaVoice.current);
            }
          }}
          maxLength={400}
          className="app-body min-h-[3.25rem] w-full resize-none rounded-input border border-hairline-strong bg-paper-raised px-4 py-3 focus:border-ink disabled:bg-paper-sunk"
        />
        {input.supported && (
          <button
            type="button"
            aria-pressed={input.listening}
            aria-label={input.listening ? "Stop listening" : "Speak your question"}
            title={input.listening ? "Stop listening" : "Speak your question"}
            disabled={locked || pending}
            onClick={() => {
              onClearError();
              if (input.listening) input.stop();
              else input.start();
            }}
            className={`relative grid size-[3.25rem] shrink-0 place-items-center rounded-full border transition-colors disabled:opacity-40 ${
              input.listening ? "border-ink bg-ink text-paper" : "border-hairline-strong bg-paper-raised text-ink hover:border-ink"
            }`}
          >
            {input.listening && !reduced && (
              <motion.span
                aria-hidden
                className="absolute inset-0 rounded-full border-2 border-ink"
                animate={{ scale: [1, 1.35], opacity: [0.5, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
              />
            )}
            {input.listening ? <Square size={18} strokeWidth={2} aria-hidden /> : <Mic size={20} strokeWidth={1.5} aria-hidden />}
          </button>
        )}
        <button
          type="button"
          aria-label="Send question"
          title="Send question"
          disabled={!text.trim() || pending || locked || input.listening}
          onClick={() => void submit(text, viaVoice.current)}
          className="grid size-[3.25rem] shrink-0 place-items-center rounded-full bg-ink text-paper transition-opacity disabled:opacity-30"
        >
          <Send size={18} strokeWidth={1.5} aria-hidden />
        </button>
      </div>

      <p className="app-small mt-2 min-h-5 text-ink-2" role="status" aria-live="polite">
        {input.listening
          ? "Listening. Tap the square when you are done."
          : pending
            ? "The interviewer is answering"
            : out.speaking
              ? ""
              : input.supported
                ? "Enter to send. Shift and Enter for a new line."
                : "Enter to send. Voice input is not supported in this browser."}
        {out.speaking && (
          <button type="button" onClick={out.stop} className="font-medium underline underline-offset-4">
            Stop reading aloud
          </button>
        )}
      </p>
      {problem && (
        <p role="alert" className="app-small mt-1 text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}
