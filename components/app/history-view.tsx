"use client";

import Link from "next/link";
import { useState } from "react";
import { useNow } from "@/hooks/use-now";
import { useAttempts, useHydrated } from "@/lib/attempt";
import { DAY } from "@/lib/journal";
import { getChallenge } from "@/lib/challenges";
import { drillStore } from "@/lib/drill-store";
import { drills } from "@/lib/drills";
import { lessonStore } from "@/lib/lesson-store";
import { lessons as allLessons } from "@/lib/lessons";
import { skillName, skills } from "@/lib/skills";

/** History (PRG-12): every Attempt and Drill, newest first. Lessons join when they exist. */
export function HistoryView() {
  const hydrated = useHydrated();
  const attempts = useAttempts();
  const responses = drillStore.use();
  const lessonProgress = lessonStore.use();
  const now = useNow(false);
  const [type, setType] = useState("");
  const [skill, setSkill] = useState("");
  const [since, setSince] = useState("");
  if (!hydrated) return null;

  const items = [
    ...Object.values(attempts).map((a) => {
      const c = getChallenge(a.challengeSlug);
      return {
        key: a.id,
        type: "Attempt",
        title: c?.title ?? "Attempt",
        skills: c?.skills ?? [],
        at: a.submittedAt ?? a.savedAt,
        note: a.status === "submitted" ? "Submitted" : "In progress",
        href: a.status === "submitted" ? `/challenges/${a.challengeSlug}/attempts/${a.id}/critique` : `/challenges/${a.challengeSlug}/attempts/${a.id}?stage=${a.stage}`,
      };
    }),
    ...responses.map((r) => {
      const d = drills.find((x) => x.slug === r.slug);
      return {
        key: r.id,
        type: "Drill",
        title: d ? `${d.scenario.split(". ")[0]}.` : r.optionLabel,
        skills: r.skills,
        at: r.at,
        note: `Chose ${r.optionLabel}`,
        href: `/learn/drills/${r.slug}`,
      };
    }),
    ...Object.entries(lessonProgress)
      .filter(([, p]) => p.completedAt)
      .map(([slug, p]) => {
        const l = allLessons.find((x) => x.slug === slug);
        return {
          key: `lesson-${slug}`,
          type: "Lesson",
          title: l?.title ?? "Lesson",
          skills: l?.skills ?? [],
          at: p.completedAt as number,
          note: "Completed",
          href: `/learn/lessons/${slug}`,
        };
      }),
  ]
    .filter((i) => !type || i.type === type)
    .filter((i) => !skill || i.skills.includes(skill as never))
    .filter((i) => !since || i.at >= now - Number(since) * DAY)
    .sort((a, b) => b.at - a.at);

  const total = Object.keys(attempts).length + responses.length + Object.values(lessonProgress).filter((p) => p.completedAt).length;
  const select = "app-body mt-1 h-11 rounded-input border border-hairline-strong bg-paper-raised px-3 focus:border-ink";

  if (total === 0) {
    return (
      <div className="max-w-[44rem] rounded-panel border border-dashed border-hairline-strong p-8">
        <p className="app-body text-ink-2">Your Attempts, Lessons and Drills appear here.</p>
        <Link href="/learn" className="app-body mt-3 inline-block font-medium underline underline-offset-4">Start a Lesson</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-4">
        <div>
          <label htmlFor="h-type" className="app-small block text-ink-2">Type</label>
          <select id="h-type" value={type} onChange={(e) => setType(e.target.value)} className={select}>
            <option value="">All</option><option value="Attempt">Attempts</option><option value="Lesson">Lessons</option><option value="Drill">Drills</option>
          </select>
        </div>
        <div>
          <label htmlFor="h-skill" className="app-small block text-ink-2">Skill</label>
          <select id="h-skill" value={skill} onChange={(e) => setSkill(e.target.value)} className={select}>
            <option value="">All Skills</option>
            {skills.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="h-since" className="app-small block text-ink-2">Date</label>
          <select id="h-since" value={since} onChange={(e) => setSince(e.target.value)} className={select}>
            <option value="">Any time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option>
          </select>
        </div>
      </div>
      <p className="app-small mt-4 text-ink-2" role="status">{items.length} {items.length === 1 ? "item" : "items"}</p>
      {items.length === 0 ? (
        <p className="app-body mt-4 text-ink-2">Nothing matches those filters.</p>
      ) : (
        <ul className="mt-3 grid gap-3">
          {items.map((i) => (
            <li key={i.key}>
              <Link href={i.href} className="block rounded-panel border border-hairline bg-paper-raised p-5 lift">
                <p className="flex items-start justify-between gap-3">
                  <span className="app-body font-medium">{i.title}</span>
                  <span className="app-micro shrink-0 rounded-pill border border-hairline-strong px-2.5 py-0.5 text-ink-2">{i.type}</span>
                </p>
                <p className="app-small mt-2 text-ink-2">
                  {i.note} · {new Date(i.at).toLocaleDateString()}
                  {i.skills.length > 0 && ` · ${i.skills.map(skillName).join(", ")}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
