"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, Check, Play, Target } from "lucide-react";
import { Fill, Spot } from "@/components/app/today/kit";
import { FilterSelect, IconTile, Pill, Rise } from "@/components/app/ui";
import { Breadcrumb } from "@/components/app/breadcrumb";
import { Sparkline } from "@/components/app/sparkline";
import { Button } from "@/components/button";
import { useHydrated } from "@/lib/attempt";
import { challenges } from "@/lib/challenges";
import { drillStore } from "@/lib/drill-store";
import { drills, type Drill } from "@/lib/drills";
import { recommendNext } from "@/lib/learn";
import { lessonStore, useCompletedLessons, type LessonProgress } from "@/lib/lesson-store";
import { lessons, lessonsForSkill, type Lesson } from "@/lib/lessons";
import { START_RATING, useRatings } from "@/lib/ratings";
import { skillHistory } from "@/lib/ratings-calc";
import { skillInfo, skillName, skills, type SkillSlug } from "@/lib/skills";

const diffOrder = { Beginner: 0, Intermediate: 1, Advanced: 2 } as const;

function statusOf(p: LessonProgress | undefined): "Completed" | "In progress" | "Not started" {
  if (p?.completedAt && p.screen === 0) return "Completed";
  if (p && p.screen > 0 && p.screen < 4) return "In progress";
  if (p?.completedAt) return "Completed";
  return "Not started";
}

function Chip({ children, done }: { children: React.ReactNode; done?: boolean }) {
  return done ? (
    <span className="app-micro flex shrink-0 items-center gap-1 rounded-pill bg-growth-soft px-2.5 py-0.5 text-growth">
      <Check size={12} strokeWidth={2.5} aria-hidden /> {children}
    </span>
  ) : (
    <Pill>{children}</Pill>
  );
}

/** Skill path (LRN-01): all 8 Skills with progress and the recommended next item. */
export function SkillPath() {
  const hydrated = useHydrated();
  const ratings = useRatings();
  const completed = useCompletedLessons();
  const responses = drillStore.use();
  if (!hydrated) return null;

  const rec = recommendNext(ratings.values, completed);

  const totalLessons = lessons.length;
  const doneLessons = lessons.filter((l) => completed.has(l.slug)).length;

  return (
    <div>
      <Rise>
        <section aria-labelledby="sp-rec">
          <h2 id="sp-rec" className="app-h">Recommended next</h2>
          {rec ? (
            <Spot href={`/learn/lessons/${rec.lesson.slug}`} dots="dark" className="group mt-3 flex flex-wrap items-center justify-between gap-5 border-[1.5px] !border-ink p-6">
              <span className="flex min-w-0 items-center gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-input bg-ink text-paper">
                  <BookOpen size={20} strokeWidth={1.5} aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="app-small block text-ink-2">Lesson · about {rec.lesson.minutes} min · {skillName(rec.skill)}</span>
                  <span className="app-scenario mt-0.5 block">{rec.lesson.title}</span>
                  <span className="app-small mt-1 block text-ink-2">{rec.reason}</span>
                </span>
              </span>
              <span className="app-body flex shrink-0 items-center gap-2 font-medium">
                Start Lesson <ArrowRight size={16} strokeWidth={1.75} className="nudge-x" aria-hidden />
              </span>
            </Spot>
          ) : (
            <div className="mt-3 rounded-panel border border-dashed border-hairline-strong p-6">
              <p className="app-body text-ink-2">You have completed every Lesson. Test it in a full round.</p>
              <Link href="/challenges" className="app-body mt-2 inline-block font-medium underline underline-offset-4">Browse Challenges</Link>
            </div>
          )}
        </section>
      </Rise>

      <section className="mt-10" aria-labelledby="sp-path">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="sp-path" className="app-h">Your Skill path</h2>
          <p className="app-small tabular text-ink-2">{doneLessons} of {totalLessons} Lessons completed</p>
        </div>
        <ul className="mt-3 grid gap-4 sm:grid-cols-2">
          {skills.map((s, i) => {
            const mine = lessonsForSkill(s.slug);
            const done = mine.filter((l) => completed.has(l.slug)).length;
            const drillsDone = new Set(responses.filter((r) => r.skills.includes(s.slug)).map((r) => r.slug)).size;
            const rating = ratings.values[s.slug];
            const mastered = mine.length > 0 && done === mine.length;
            return (
              <li key={s.slug}>
                <Rise i={i}>
                  <Spot href={`/learn/skills/${s.slug}`} className="group block p-5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="app-body font-medium">{s.name}</span>
                      {mastered ? <Chip done>Completed</Chip> : <span className="app-small tabular text-ink-2">{rating === undefined ? "Not rated" : `Rating ${rating}`}</span>}
                    </div>
                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-hairline-strong" role="img" aria-label={`${done} of ${mine.length} Lessons completed`}>
                      <Fill amount={mine.length ? done / mine.length : 0} delay={0.15 + i * 0.04} className="rounded-full bg-ink" />
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span className="app-small tabular text-ink-2">
                        {done} of {mine.length} Lessons · {drillsDone} {drillsDone === 1 ? "Drill" : "Drills"}
                      </span>
                      <ArrowRight size={15} strokeWidth={1.75} className="nudge-x text-ink-3 group-hover:text-ink" aria-hidden />
                    </div>
                  </Spot>
                </Rise>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

/** All Lessons (LRN-02): browse and filter. */
export function LessonsList() {
  const hydrated = useHydrated();
  const progress = lessonStore.use();
  const [skill, setSkill] = useState("");
  const [diff, setDiff] = useState("");
  const [status, setStatus] = useState("");
  if (!hydrated) return null;

  const shown = lessons
    .filter((l) => !skill || l.skills.includes(skill as SkillSlug))
    .filter((l) => !diff || l.difficulty === diff)
    .filter((l) => !status || statusOf(progress[l.slug]) === status);

  return (
    <div>
      <div className="flex flex-wrap gap-4">
        <FilterSelect id="l-skill" label="Skill" value={skill} onChange={setSkill}>
            <option value="">All Skills</option>
            {skills.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </FilterSelect>
        <FilterSelect id="l-diff" label="Difficulty" value={diff} onChange={setDiff}>
            <option value="">All</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option>
          </FilterSelect>
        <FilterSelect id="l-status" label="Status" value={status} onChange={setStatus}>
            <option value="">All</option><option>Not started</option><option>In progress</option><option>Completed</option>
          </FilterSelect>
      </div>
      <p className="app-small mt-4 text-ink-2" role="status">{shown.length} {shown.length === 1 ? "Lesson" : "Lessons"}</p>
      {shown.length === 0 ? (
        <p className="app-body mt-4 text-ink-2">No Lessons match those filters.</p>
      ) : (
        <ul className="mt-3 grid gap-3">
          {shown.map((l, i) => <LessonRow key={l.slug} lesson={l} status={statusOf(progress[l.slug])} i={i} />)}
        </ul>
      )}
    </div>
  );
}

function LessonRow({ lesson: l, status, i = 0 }: { lesson: Lesson; status: string; i?: number }) {
  const done = status === "Completed";
  return (
    <li>
      <Rise i={i}>
        <Spot href={`/learn/lessons/${l.slug}`} className="group flex items-center gap-4 p-4">
          {done ? (
            <span className="grid size-11 shrink-0 place-items-center rounded-input bg-growth-soft text-growth">
              <Check size={18} strokeWidth={2.25} aria-hidden />
            </span>
          ) : (
            <IconTile><BookOpen size={18} strokeWidth={1.5} aria-hidden /></IconTile>
          )}
          <span className="min-w-0 flex-1">
            <span className="app-body block font-medium">{l.title}</span>
            <span className="app-small block text-ink-2">
              {l.concept} · {l.difficulty} · about {l.minutes} min · {l.skills.map(skillName).join(", ")}
            </span>
          </span>
          <Chip done={done}>{status}</Chip>
        </Spot>
      </Rise>
    </li>
  );
}

/** All Drills (LRN-03): browse and filter (DR-9). */
export function DrillsList() {
  const hydrated = useHydrated();
  const responses = drillStore.use();
  const [skill, setSkill] = useState("");
  const [diff, setDiff] = useState("");
  if (!hydrated) return null;

  const done = new Map<string, number>();
  responses.forEach((r) => done.set(r.slug, (done.get(r.slug) ?? 0) + 1));
  const shown = drills
    .filter((d) => !skill || d.skills.includes(skill as SkillSlug))
    .filter((d) => !diff || d.difficulty === diff);

  return (
    <div>
      <div className="flex flex-wrap gap-4">
        <FilterSelect id="d-skill" label="Skill" value={skill} onChange={setSkill}>
            <option value="">All Skills</option>
            {skills.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </FilterSelect>
        <FilterSelect id="d-diff" label="Difficulty" value={diff} onChange={setDiff}>
            <option value="">All</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option>
          </FilterSelect>
      </div>
      <p className="app-small mt-4 text-ink-2" role="status">{shown.length} {shown.length === 1 ? "Drill" : "Drills"}</p>
      <ul className="mt-3 grid gap-3">
        {shown.map((d, i) => <DrillRow key={d.slug} drill={d} times={done.get(d.slug) ?? 0} i={i} />)}
      </ul>
    </div>
  );
}

function DrillRow({ drill: d, times, i = 0 }: { drill: Drill; times: number; i?: number }) {
  return (
    <li>
      <Rise i={i}>
        <Spot href={`/learn/drills/${d.slug}`} className="group flex items-center gap-4 p-4">
          <IconTile size="size-11">
            <Play size={17} strokeWidth={1.5} aria-hidden />
          </IconTile>
          <span className="min-w-0 flex-1">
            <span className="app-body block font-medium">{d.scenario.split(". ")[0]}.</span>
            <span className="app-small block text-ink-2">{d.difficulty} · {d.minutes} min · {d.skills.map(skillName).join(", ")}</span>
          </span>
          {times > 0 && <Chip done>{times === 1 ? "Done" : `Done ${times} times`}</Chip>}
        </Spot>
      </Rise>
    </li>
  );
}

/** Skill page (LRN-04): description, Rating, Lessons, Drills, Challenges and common mistakes. */
export function LearnSkill({ slug }: { slug: SkillSlug }) {
  const hydrated = useHydrated();
  const ratings = useRatings();
  const progress = lessonStore.use();
  const responses = drillStore.use();
  if (!hydrated) return null;

  const info = skillInfo[slug];
  const name = skillName(slug);
  const rating = ratings.values[slug];
  const hist = skillHistory(ratings.applied, slug);
  const mine = [...lessonsForSkill(slug)].sort(
    (a, b) => (a.skills[0] === slug ? 0 : 1) - (b.skills[0] === slug ? 0 : 1) || diffOrder[a.difficulty] - diffOrder[b.difficulty],
  );
  const theDrills = drills.filter((d) => d.skills.includes(slug));
  const theChallenges = challenges.filter((c) => c.skills.includes(slug));

  return (
    <div>
      <Breadcrumb items={[{ label: "Skill path", href: "/learn" }, { label: name }]} />
      <Rise>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6 rounded-panel border border-hairline bg-paper-raised p-6">
          <div className="max-w-[34rem]">
            <h2 className="app-title text-[40px]">{name}</h2>
            <p className="app-body mt-2 text-ink-2">{info.definition}</p>
          </div>
          <div className="flex items-center gap-5">
            <p className="app-body tabular">
              {rating === undefined ? <span className="text-ink-2">Not rated yet</span> : <><span className="text-[32px] font-semibold leading-none">{rating}</span> <span className="text-ink-2">Rating</span></>}
            </p>
            <Sparkline values={[START_RATING, ...hist.map((h) => h.value)]} />
          </div>
          <Link href={`/progress/skills/${slug}`} className="app-small w-full font-medium underline underline-offset-4">Rating history</Link>
        </div>
      </Rise>

      <section className="mt-10" aria-labelledby="ls-l">
        <h3 id="ls-l" className="app-h">Lessons</h3>
        {mine.length === 0 ? (
          <p className="app-body mt-3 text-ink-2">No Lessons for this Skill yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {mine.map((l, i) => <LessonRow key={l.slug} lesson={l} status={statusOf(progress[l.slug])} i={i} />)}
          </ul>
        )}
      </section>

      <section className="mt-10" aria-labelledby="ls-d">
        <h3 id="ls-d" className="app-h">Drills</h3>
        {theDrills.length === 0 ? (
          <p className="app-body mt-3 text-ink-2">No Drills for this Skill yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {theDrills.map((d, i) => <DrillRow key={d.slug} drill={d} times={responses.filter((r) => r.slug === d.slug).length} i={i} />)}
          </ul>
        )}
      </section>

      <section className="mt-10" aria-labelledby="ls-c">
        <h3 id="ls-c" className="app-h">Challenges that test this Skill</h3>
        {theChallenges.length === 0 ? (
          <p className="app-body mt-3 text-ink-2">No Challenge tests this Skill yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {theChallenges.map((c) => (
              <li key={c.slug}>
                <Spot href={`/challenges/${c.slug}`} className="group flex items-center gap-4 p-4">
                  <IconTile size="size-11">
                    <Target size={18} strokeWidth={1.5} aria-hidden />
                  </IconTile>
                  <span className="min-w-0 flex-1">
                    <span className="app-body block font-medium">{c.title}</span>
                    <span className="app-small block text-ink-2">{c.difficulty} · written for {c.targetLevel} · {c.minutes} min</span>
                  </span>
                </Spot>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10" aria-labelledby="ls-m">
        <h3 id="ls-m" className="app-h">Common mistakes</h3>
        <ul className="app-body mt-3 grid list-disc gap-2 pl-5">
          {info.mistakes.map((m) => <li key={m}>{m}</li>)}
        </ul>
      </section>

      <div className="mt-10">
        <Button href="/learn" variant="secondary">Back to Skill path</Button>
      </div>
    </div>
  );
}
