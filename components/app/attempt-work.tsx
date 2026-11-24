"use client";

import { usePhoto, useThumb, type Attempt } from "@/lib/attempt";
import type { Challenge } from "@/lib/challenges";

/** The read-only record of what the learner submitted. */
export function AttemptWork({ challenge, a }: { challenge: Challenge; a: Attempt }) {
  const photo = usePhoto(a.id);
  const thumb = useThumb(a.id);
  const image = a.sketchKind === "photo" ? photo : thumb;
  const w = a.writeup;
  return (
    <div>
      <Section title="Clarifying questions">
        {a.qa.length === 0 ? (
          <Muted>No questions asked.</Muted>
        ) : (
          <ol className="grid gap-4">
            {a.qa.map((t) => (
              <li key={t.id}>
                <p className="app-body font-medium">{t.q}</p>
                <p className="app-body mt-1 text-ink-2">{t.a}</p>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <Section title="Assumptions and user">
        {a.assumptions.length > 0 && (
          <ul className="app-body grid list-disc gap-1 pl-5">
            {a.assumptions.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        )}
        <p className="app-body mt-3">
          <span className="font-medium">User:</span> {a.chosenUser || "Not added"}
        </p>
        {a.chosenUserWhy && <p className="app-body mt-1 text-ink-2">{a.chosenUserWhy}</p>}
      </Section>

      <Section title="Sketch">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="Your sketch" className="w-full rounded-panel border border-hairline bg-paper-raised object-contain" />
        ) : (
          <Muted>No sketch added.</Muted>
        )}
      </Section>

      <Section title="Write-up">
        {(
          [
            ["Priorities", w.priorities],
            ["Tradeoffs", w.tradeoffs],
            ["What you cut", w.cut],
            ["What you would test", w.test],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="mb-5 last:mb-0">
            <p className="app-small font-medium text-ink-2">{k}</p>
            <p className="app-body mt-1 whitespace-pre-wrap">{v || "Not added"}</p>
          </div>
        ))}
      </Section>

      {challenge.followUps.some((_, i) => a.followUps[String(i)]?.trim()) && (
        <Section title="Follow-ups">
          {challenge.followUps.map((q, i) =>
            a.followUps[String(i)]?.trim() ? (
              <div key={q} className="mb-5 last:mb-0">
                <p className="app-body font-medium">{q}</p>
                <p className="app-body mt-1 whitespace-pre-wrap text-ink-2">{a.followUps[String(i)]}</p>
              </div>
            ) : null,
          )}
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 border-t border-hairline pt-6 first:mt-0 first:border-0 first:pt-0">
      <h3 className="app-h">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}
function Muted({ children }: { children: React.ReactNode }) {
  return <p className="app-body text-ink-2">{children}</p>;
}
