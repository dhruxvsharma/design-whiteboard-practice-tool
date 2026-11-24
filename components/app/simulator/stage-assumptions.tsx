"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { updateAttempt, type Attempt } from "@/lib/attempt";
import { TextField, TextInput } from "./field";

export function StageAssumptions({ attempt, locked }: { attempt: Attempt; locked: boolean }) {
  const [draft, setDraft] = useState("");

  function add() {
    const t = draft.trim();
    if (!t || locked) return;
    updateAttempt(attempt.id, (a) => ({ assumptions: [...a.assumptions, t] }));
    setDraft("");
  }

  return (
    <div>
      <h1 className="app-title">Assumptions and user</h1>
      <p className="app-body mt-2 max-w-[34rem] text-ink-2">
        Say what you are assuming where the brief was silent, then choose the one user you are
        designing for first.
      </p>

      <section className="mt-10" aria-labelledby="assume-h">
        <label id="assume-h" htmlFor="assume" className="app-h block">
          Assumptions
        </label>
        <p className="app-small mt-1 text-ink-2">
          One per line. For each, think about how you would check it.
        </p>
        <div className="mt-3 flex gap-3">
          <input
            id="assume"
            value={draft}
            disabled={locked}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            className="app-body h-12 w-full rounded-input border border-hairline-strong bg-paper-raised px-4 focus:border-ink disabled:bg-paper-sunk"
          />
          <Button onClick={add} disabled={!draft.trim() || locked} variant="secondary">
            Add
          </Button>
        </div>

        {attempt.assumptions.length > 0 && (
          <ul className="mt-4 grid gap-2">
            {attempt.assumptions.map((a, i) => (
              <li
                key={`${a}-${i}`}
                className="flex items-start justify-between gap-3 rounded-panel border border-hairline bg-paper-raised py-3 pl-4 pr-2"
              >
                <span className="app-body">{a}</span>
                <button
                  type="button"
                  disabled={locked}
                  aria-label={`Remove assumption: ${a}`}
                  onClick={() =>
                    updateAttempt(attempt.id, (x) => ({
                      assumptions: x.assumptions.filter((_, j) => j !== i),
                    }))
                  }
                  className="grid size-9 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-paper-sunk hover:text-ink"
                >
                  <X size={18} strokeWidth={1.5} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-10 grid gap-6">
        <TextInput
          label="Your user"
          hint="Who are you designing for first?"
          value={attempt.chosenUser}
          disabled={locked}
          onChange={(v) => updateAttempt(attempt.id, { chosenUser: v })}
        />
        <TextField
          label="Why this user first"
          hint="What makes this the right place to start?"
          value={attempt.chosenUserWhy}
          disabled={locked}
          rows={3}
          onChange={(v) => updateAttempt(attempt.id, { chosenUserWhy: v })}
        />
      </div>
    </div>
  );
}
