"use client";

import { AttemptTabs } from "@/components/app/attempt-tabs";
import { Breadcrumb } from "@/components/app/breadcrumb";
import { Button } from "@/components/button";
import { useAttempt, useHydrated, type Attempt } from "@/lib/attempt";
import type { Challenge } from "@/lib/challenges";

/**
 * Shared frame for Perspectives and Compare: breadcrumb, title, results tabs,
 * and the locked state (SYS-05) until the Attempt is submitted (PE-1).
 */
export function ResultsShell({
  challenge,
  attemptId,
  page,
  children,
}: {
  challenge: Challenge;
  attemptId: string;
  page: string;
  children: (attempt: Attempt) => React.ReactNode;
}) {
  const hydrated = useHydrated();
  const attempt = useAttempt(attemptId);
  if (!hydrated) return null;

  if (!attempt || attempt.challengeSlug !== challenge.slug) {
    return (
      <div className="max-w-[32rem]">
        <h1 className="app-title">We could not find this Attempt</h1>
        <p className="app-body mt-3 text-ink-2">Attempts are saved on the device where you started them.</p>
        <div className="mt-6">
          <Button href="/challenges">Browse Challenges</Button>
        </div>
      </div>
    );
  }

  const locked = attempt.status !== "submitted";

  return (
    <div className="max-w-[56rem]">
      <Breadcrumb
        items={[
          { label: "Challenges", href: "/challenges" },
          { label: challenge.title, href: `/challenges/${challenge.slug}` },
          { label: page },
        ]}
      />
      <h1 className="app-title mt-6">{page}</h1>
      <AttemptTabs slug={challenge.slug} id={attempt.id} />
      <div className="mt-10">
        {locked ? (
          <Locked
            href={`/challenges/${challenge.slug}/attempts/${attempt.id}?stage=${attempt.status === "in_progress" ? 6 : attempt.stage}`}
          />
        ) : (
          children(attempt)
        )}
      </div>
    </div>
  );
}

/** SYS-05: same layout as unlocked, structure drawn as outlines, one clear action. */
function Locked({ href }: { href: string }) {
  return (
    <div aria-live="polite">
      <div className="flex gap-2" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-10 w-24 rounded-pill border border-dashed border-hairline-strong" />
        ))}
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-36 rounded-panel border border-dashed border-hairline-strong" />
        ))}
      </div>
      <div className="mt-10 max-w-[32rem]">
        <p className="app-h">Submit your Attempt to unlock</p>
        <p className="app-body mt-1 text-ink-2">
          You see how others solved it after you commit your own answer. That is how the comparison
          teaches you something.
        </p>
        <div className="mt-5">
          <Button href={href}>Back to your Attempt</Button>
        </div>
      </div>
    </div>
  );
}
