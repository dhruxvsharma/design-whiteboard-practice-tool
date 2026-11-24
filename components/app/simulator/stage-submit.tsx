"use client";

import { Check, Minus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/app/dialog";
import { updateAttempt, usePhoto, type Attempt } from "@/lib/attempt";
import type { Challenge } from "@/lib/challenges";
import { TextField } from "./field";

const filled = (s: string) => s.trim().length > 0;

/** What must exist before an Attempt can be submitted, and what is recommended. */
export function checklist(a: Attempt, hasPhoto: boolean) {
  const sketched = a.sketchKind === "photo" ? hasPhoto : a.canvasShapes > 0;
  return {
    required: [
      { label: "A chosen user", ok: filled(a.chosenUser) },
      { label: "Priorities", ok: filled(a.writeup.priorities) },
      { label: "Tradeoffs", ok: filled(a.writeup.tradeoffs) },
    ],
    recommended: [
      { label: "At least one clarifying question", ok: a.qa.length > 0 },
      { label: "At least one assumption", ok: a.assumptions.length > 0 },
      { label: "A sketch", ok: sketched },
      { label: "What you cut", ok: filled(a.writeup.cut) },
      { label: "What you would test", ok: filled(a.writeup.test) },
    ],
  };
}

export function StageSubmit({
  challenge,
  attempt,
  locked,
}: {
  challenge: Challenge;
  attempt: Attempt;
  locked: boolean;
}) {
  const router = useRouter();
  const photo = usePhoto(attempt.id);
  const [confirm, setConfirm] = useState(false);
  const list = checklist(attempt, Boolean(photo));
  // When the clock ran out, submit whatever exists: an incomplete Attempt is still an Attempt.
  const canSubmit = locked || list.required.every((r) => r.ok);

  function submit() {
    updateAttempt(attempt.id, { status: "submitted", submittedAt: Date.now() });
    router.push(`/challenges/${challenge.slug}/attempts/${attempt.id}/critique`);
  }

  return (
    <div>
      <h1 className="app-title">Follow-ups and submit</h1>
      {locked && (
        <p className="app-body mt-3 rounded-panel border border-hairline-strong bg-paper-raised p-4">
          Time is up. Your work is saved. Submit your Attempt below.
        </p>
      )}
      <p className="app-body mt-2 max-w-[34rem] text-ink-2">
        Optional. A real interviewer would push on your reasoning. Answer in a sentence or two.
        Spoken follow-ups come in a later build.
      </p>

      <div className="mt-8 grid gap-8">
        {challenge.followUps.map((q, i) => (
          <TextField
            key={q}
            label={q}
            optionalNote="Optional"
            value={attempt.followUps[String(i)] ?? ""}
            rows={3}
            onChange={(v) =>
              updateAttempt(attempt.id, (a) => ({ followUps: { ...a.followUps, [String(i)]: v } }))
            }
          />
        ))}
      </div>

      <fieldset className="mt-12">
        <legend className="app-h">How confident are you in this answer?</legend>
        <p className="app-small mt-1 text-ink-2">
          Optional. You rate it now, before your Critique, so Calibration can later compare your
          confidence with your result.
        </p>
        <div className="mt-3 flex items-center gap-2" role="radiogroup" aria-label="Confidence from 1 to 5">
          <span className="app-small mr-1 text-ink-2" aria-hidden>Not sure</span>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={attempt.confidence === n}
              aria-label={`${n} of 5`}
              onClick={() => updateAttempt(attempt.id, { confidence: attempt.confidence === n ? undefined : n })}
              className={`tabular size-11 rounded-full border text-[15px] font-medium transition-colors duration-150 ${
                attempt.confidence === n
                  ? "border-ink bg-ink text-paper"
                  : "border-hairline-strong bg-paper-raised text-ink hover:border-ink"
              }`}
            >
              {n}
            </button>
          ))}
          <span className="app-small ml-1 text-ink-2" aria-hidden>Very sure</span>
        </div>
      </fieldset>

      <h2 className="app-h mt-12">Before you submit</h2>
      <ul className="mt-4 grid gap-2.5">
        {[...list.required, ...list.recommended].map((item, idx) => {
          const required = idx < list.required.length;
          return (
            <li key={item.label} className="app-body flex items-center gap-3">
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full ${
                  item.ok ? "bg-growth-soft text-growth" : "bg-paper-sunk text-ink-2"
                }`}
              >
                {item.ok ? (
                  <Check size={14} strokeWidth={2} aria-hidden />
                ) : (
                  <Minus size={14} strokeWidth={2} aria-hidden />
                )}
              </span>
              <span>
                {item.label}
                <span className="app-small ml-2 text-ink-2">
                  {item.ok ? "Added" : required ? "Needed to submit" : "Not added yet"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-10">
        <Button size="lg" disabled={!canSubmit} onClick={() => setConfirm(true)}>
          Submit Attempt
        </Button>
        {!canSubmit && (
          <p className="app-small mt-3 text-ink-2">
            Add the items marked needed to submit.
          </p>
        )}
        {locked && !list.required.every((r) => r.ok) && (
          <p className="app-small mt-3 text-ink-2">
            Some needed items are missing. You can still submit what you have.
          </p>
        )}
      </div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Submit this Attempt?">
        <p className="app-body mt-2 text-ink-2">
          You cannot edit it after you submit. The clock stops, and See how others solved it
          unlocks.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirm(false)}>
            Keep working
          </Button>
          <Button onClick={submit}>Submit Attempt</Button>
        </div>
      </Dialog>
    </div>
  );
}
