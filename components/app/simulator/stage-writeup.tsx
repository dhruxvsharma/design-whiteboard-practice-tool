"use client";

import { updateAttempt, type Attempt } from "@/lib/attempt";
import { TextField } from "./field";

export function StageWriteup({ attempt, locked }: { attempt: Attempt; locked: boolean }) {
  const w = attempt.writeup;
  const set = (k: keyof Attempt["writeup"]) => (v: string) =>
    updateAttempt(attempt.id, (a) => ({ writeup: { ...a.writeup, [k]: v } }));

  return (
    <div>
      <h1 className="app-title">Write-up</h1>
      <p className="app-body mt-2 max-w-[34rem] text-ink-2">
        This is what gets compared and critiqued. Be specific about your reasoning, not the
        pixels.
      </p>
      <div className="mt-10 grid gap-10">
        <TextField
          label="Priorities"
          hint="What did you put first, and why?"
          value={w.priorities}
          disabled={locked}
          onChange={set("priorities")}
        />
        <TextField
          label="Tradeoffs"
          hint="For each choice, what does it optimize for and what does it give up?"
          value={w.tradeoffs}
          disabled={locked}
          onChange={set("tradeoffs")}
        />
        <TextField
          label="What you cut"
          hint="What did you leave out on purpose?"
          value={w.cut}
          disabled={locked}
          onChange={set("cut")}
        />
        <TextField
          label="What you would test"
          hint="What is your riskiest assumption, and how would you check it?"
          value={w.test}
          disabled={locked}
          onChange={set("test")}
        />
      </div>
    </div>
  );
}
