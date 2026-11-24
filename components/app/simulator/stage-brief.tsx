"use client";

import { Button } from "@/components/button";
import { updateAttempt, type Attempt } from "@/lib/attempt";
import type { Challenge } from "@/lib/challenges";
import { skillName } from "@/lib/skills";

export function StageBrief({
  challenge,
  attempt,
  go,
}: {
  challenge: Challenge;
  attempt: Attempt;
  go: (n: number) => void;
}) {
  const started = Boolean(attempt.startedAt);

  function start() {
    updateAttempt(attempt.id, (a) => ({ startedAt: a.startedAt ?? Date.now() }));
    go(2);
  }

  return (
    <div>
      <p className="app-small text-ink-2">
        {challenge.track} · {challenge.difficulty} · written for {challenge.targetLevel}
      </p>
      <h1 className="app-scenario mt-4">{challenge.prompt}</h1>

      {challenge.background && challenge.background.length > 0 && (
        <>
          <h2 className="app-h mt-10">The situation</h2>
          <div className="app-body mt-3 grid max-w-[40rem] gap-3 text-ink-2">
            {challenge.background.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </>
      )}

      {challenge.voices && challenge.voices.length > 0 && (
        <>
          <h2 className="app-h mt-10">What people on the team are saying</h2>
          <ul className="mt-3 grid max-w-[40rem] gap-4">
            {challenge.voices.map((v) => (
              <li key={v.who} className="border-l-2 border-hairline-strong pl-4">
                <p className="app-body">{v.says}</p>
                <p className="app-small mt-1 text-ink-2">{v.who}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="app-h mt-10">Constraints</h2>
      <ul className="app-body mt-3 grid list-disc gap-2 pl-5">
        {challenge.constraints.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>

      <h2 className="app-h mt-10">How this round works</h2>
      <ol className="app-body mt-3 grid list-decimal gap-2 pl-5">
        <li>Ask clarifying questions. The interviewer knows the project well, but not every detail.</li>
        <li>State your assumptions and choose one user.</li>
        <li>Sketch the key moment, or upload a photo of a sketch.</li>
        <li>Write up your priorities, tradeoffs, cuts and tests.</li>
      </ol>

      <p className="app-small mt-8 text-ink-2">
        Skills in play: {challenge.skills.map(skillName).join(", ")}.{" "}
        {attempt.mode === "interview"
          ? `You have ${challenge.minutes} minutes. The clock starts when you continue and does not pause.`
          : `Suggested time is ${challenge.minutes} minutes. The clock is a guide and never locks anything.`}
      </p>

      <div className="mt-8">
        <Button onClick={start} size="lg">
          {started ? "Continue to Clarify" : "Start the clock"}
        </Button>
      </div>
    </div>
  );
}
