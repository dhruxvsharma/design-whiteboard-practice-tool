"use client";

import Link from "next/link";
import { PaidOnly } from "@/components/app/plan";
import { RatingTile, StreakTile, XpTile } from "@/components/app/today/stat-tiles";
import { Rise } from "@/components/app/ui";
import { Sparkline } from "@/components/app/sparkline";
import { useAttempts, useHydrated } from "@/lib/attempt";
import { buildCalibration, verdictText } from "@/lib/calibration";
import { useCalibrationEntries } from "@/lib/calibration-data";
import { getChallenge } from "@/lib/challenges";
import { useSavedCards } from "@/lib/decision-cards-store";
import { buildProfile, insight, MIN_PROFILE_DECISIONS } from "@/lib/profile";
import { START_RATING, useRatings } from "@/lib/ratings";
import { ActivityGrid, RatingMomentum, WeeklySummary } from "@/components/app/progress-widgets";
import { skillHistory } from "@/lib/ratings-calc";
import { skills } from "@/lib/skills";

/** Progress overview (PRG-01): ratings, recent Attempts, Decision Profile insight, Calibration highlight. */
export function ProgressOverview() {
  const hydrated = useHydrated();
  const ratings = useRatings();
  const cards = useSavedCards();
  const attempts = useAttempts();
  const entries = useCalibrationEntries();
  if (!hydrated) return null;

  const profile = buildProfile(cards);
  const text = insight(profile);
  const cal = buildCalibration(entries);
  const recent = Object.values(attempts).sort((a, b) => b.savedAt - a.savedAt).slice(0, 3);

  return (
    <div>
      <Rise>
        <div className="grid gap-4 sm:grid-cols-3">
          <StreakTile />
          <RatingTile />
          <XpTile />
        </div>
      </Rise>
      <section className="mt-6" aria-labelledby="o-activity">
        <WeeklySummary />
        <Link href="/today" className="app-small mt-3 inline-block font-medium underline underline-offset-4">Go to the Daily Set</Link>
      </section>

      {/* Activity grid */}
      <section className="mt-12" id="o-activity">
        <ActivityGrid />
      </section>

      <section className="mt-12" aria-labelledby="o-ratings">
        <div className="flex items-baseline justify-between">
          <h2 id="o-ratings" className="app-h">Ratings</h2>
          <Link href="/progress/skills" className="app-small font-medium underline underline-offset-4">All Skills</Link>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {skills.map((s) => {
            const v = ratings.values[s.slug];
            const hist = skillHistory(ratings.applied, s.slug);
            return (
              <li key={s.slug}>
                <Link href={`/progress/skills/${s.slug}`} className="flex items-center justify-between gap-3 rounded-panel border border-hairline bg-paper-raised px-4 py-3 lift">
                  <span>
                    <span className="app-body block">{s.name}</span>
                    <span className="app-small tabular text-ink-2">{v === undefined ? "Not rated yet" : v}</span>
                  </span>
                  <Sparkline values={[START_RATING, ...hist.map((h) => h.value)]} width={80} height={28} />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="o-momentum">
        <RatingMomentum />
      </section>

      <section className="mt-12" aria-labelledby="o-profile">
        <h2 id="o-profile" className="app-h">Decision Profile</h2>
        <div className="mt-4 rounded-panel border border-hairline bg-paper-raised p-5">
          {text ? (
            <p className="app-body">{text}</p>
          ) : (
            <p className="app-body text-ink-2">
              {cards.length === 0
                ? "Your tendencies appear once you have saved a few decisions."
                : `Save ${Math.max(1, MIN_PROFILE_DECISIONS - profile.decisions)} more ${MIN_PROFILE_DECISIONS - profile.decisions === 1 ? "decision" : "decisions"} with tradeoff chips to see your tendencies.`}
            </p>
          )}
          <Link href="/progress/decisions" className="app-small mt-3 inline-block font-medium underline underline-offset-4">
            See your Decision Profile
          </Link>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="o-cal">
        <h2 id="o-cal" className="app-h">Calibration</h2>
        <div className="mt-4">
          <PaidOnly title="Calibration is part of the paid plan" description="See whether your confidence matches how your answers actually turn out.">
            <div className="rounded-panel border border-hairline bg-paper-raised p-5">
              <p className="app-body">
                {cal.enough ? verdictText[cal.verdict] : `Calibration needs ${5} answers with a confidence rating and a result. You have ${cal.n}.`}
              </p>
              <Link href="/progress/decisions/calibration" className="app-small mt-3 inline-block font-medium underline underline-offset-4">
                Open Calibration
              </Link>
            </div>
          </PaidOnly>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="o-recent">
        <div className="flex items-baseline justify-between">
          <h2 id="o-recent" className="app-h">Recent Attempts</h2>
          <Link href="/progress/history" className="app-small font-medium underline underline-offset-4">History</Link>
        </div>
        {recent.length === 0 ? (
          <div className="mt-4 rounded-panel border border-dashed border-hairline-strong p-6">
            <p className="app-body text-ink-2">No Attempts yet.</p>
            <Link href="/challenges" className="app-body mt-2 inline-block font-medium underline underline-offset-4">Start a Challenge</Link>
          </div>
        ) : (
          <ul className="mt-4 grid gap-3">
            {recent.map((a) => {
              const c = getChallenge(a.challengeSlug);
              return (
                <li key={a.id}>
                  <Link
                    href={a.status === "submitted" ? `/challenges/${a.challengeSlug}/attempts/${a.id}/critique` : `/challenges/${a.challengeSlug}/attempts/${a.id}?stage=${a.stage}`}
                    className="block rounded-panel border border-hairline bg-paper-raised px-5 py-4 lift"
                  >
                    <p className="app-body font-medium">{c?.title ?? "Attempt"}</p>
                    <p className="app-small mt-1 text-ink-2">
                      {a.status === "submitted" ? "Submitted" : "In progress"} · {new Date(a.savedAt).toLocaleDateString()}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
