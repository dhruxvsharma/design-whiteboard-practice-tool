"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/button";
import { createAttempt } from "@/lib/attempt";
import type { Challenge, Mode } from "@/lib/challenges";

const modes: { id: Mode; name: string; text: string }[] = [
  { id: "interview", name: "Interview mode", text: "A strict timer and no hints. The closest thing to the real round." },
  { id: "practice", name: "Practice mode", text: "Hints are available and the timer is only a guide." },
];

/** Mode choice and Start Challenge (CHL-02, WB-1). */
export function ChallengeStart({ challenge }: { challenge: Challenge }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("practice");

  function start() {
    const attempt = createAttempt(challenge, mode);
    router.push(`/challenges/${challenge.slug}/attempts/${attempt.id}?stage=1`);
  }

  return (
    <div>
      <fieldset>
        <legend className="app-h">Mode</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {modes.map((m) => {
            const on = mode === m.id;
            return (
              <label
                key={m.id}
                className={`lift block cursor-pointer rounded-panel bg-paper-raised p-5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                  on ? "border-[1.5px] border-ink" : "border border-hairline hover:border-hairline-strong"
                }`}
              >
                <input
                  type="radio"
                  name="mode"
                  value={m.id}
                  checked={on}
                  onChange={() => setMode(m.id)}
                  className="sr-only-text"
                />
                <span className="app-body block font-medium">{m.name}</span>
                <span className="app-small mt-1 block text-ink-2">{m.text}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-8">
        <Button size="lg" onClick={start}>
          Start Challenge
        </Button>
      </div>
    </div>
  );
}
