"use client";

/**
 * Progress page widgets (PRG-01, PRG-02).
 * Five additions: activity grid, radar chart, rating momentum strip,
 * streak anatomy card, and weekly summary bar.
 * All tokens and rules come from docs/design.md.
 */

import Link from "next/link";
import { useAttempts, useHydrated } from "@/lib/attempt";
import { dailyStore } from "@/lib/daily-set-store";
import { localDate, addDays } from "@/lib/streak";
import { START_RATING, useRatings } from "@/lib/ratings";
import { skillHistory } from "@/lib/ratings-calc";
import { skills } from "@/lib/skills";
import { useNow } from "@/hooks/use-now";

// ─── helpers ────────────────────────────────────────────────────────────────

function daysAgo(today: string, n: number): string {
  return addDays(today, -n);
}

/** Format YYYY-MM-DD to a short month name. */
function monthLabel(date: string): string {
  const [y, m] = date.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleString("default", { month: "short" });
}

/** Day of week: 0 = Sun … 6 = Sat */
function weekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

// ─── Activity grid ───────────────────────────────────────────────────────────

type DayKind = "challenge" | "lesson" | "drill" | "done" | "empty" | "future";

function cellColor(kind: DayKind): string {
  switch (kind) {
    case "challenge": return "var(--ink)";
    case "done":      return "var(--growth)";
    case "lesson":    return "var(--optimizes)";
    case "drill":     return "var(--gives-up)";
    case "future":    return "transparent";
    default:          return "var(--hairline-strong)";
  }
}

function cellLabel(kind: DayKind): string {
  switch (kind) {
    case "challenge": return "Challenge submitted";
    case "done":      return "Daily Set completed";
    case "lesson":    return "Lesson completed";
    case "drill":     return "Drill completed";
    case "future":    return "";
    default:          return "No activity";
  }
}

/**
 * GitHub-style 52-week activity grid. Each column is one week (Mon–Sun),
 * each cell one day. Color encodes the best thing done that day.
 */
export function ActivityGrid() {
  const hydrated = useHydrated();
  const now = useNow(false);
  const all = dailyStore.use();
  const attempts = useAttempts();

  if (!hydrated || !now) return <ActivityGridSkeleton />;

  const today = localDate(now);

  // Build a set of dates with activity
  const dailyDone = new Set(
    Object.values(all)
      .filter((r) => r.completedDate)
      .map((r) => r.completedDate as string),
  );
  const dailyPartial = new Set(
    Object.values(all)
      .filter((r) => !r.completedDate && r.step > 0)
      .map((r) => r.date),
  );
  const challengeDates = new Set(
    Object.values(attempts)
      .filter((a) => a.submittedAt)
      .map((a) => localDate(a.submittedAt!)),
  );

  // 364 days back = 52 complete weeks, anchored so today is in the last column
  const todayWd = weekday(today); // 0 Sun … 6 Sat
  // We want last column to end on today; pad forward to Saturday
  const daysToEnd = 6 - todayWd; // 0 if today is Sat
  const totalDays = 364 + daysToEnd; // always fills 52 weeks + partial current week
  const startDate = daysAgo(today, totalDays - daysToEnd);

  // Build grid: columns left to right, rows top to bottom (Mon=0 … Sun=6)
  const ROWS = 7;
  const COLS = Math.ceil((totalDays + 1) / ROWS);

  type Cell = { date: string; kind: DayKind; col: number; row: number };
  const cells: Cell[] = [];
  // Pad leading empty cells if startDate doesn't land on Monday
  const startWd = weekday(startDate);
  const padBefore = startWd === 0 ? 0 : startWd; // Mon-aligned: adjust
  // Actually align to Mon (day 1 of display week)
  const displayStart = addDays(startDate, -((startWd + 6) % 7)); // back to nearest Mon

  for (let col = 0; col < COLS; col++) {
    for (let row = 0; row < ROWS; row++) {
      const offset = col * ROWS + row;
      const date = addDays(displayStart, offset);
      let kind: DayKind;
      if (date > today) {
        kind = "future";
      } else if (date < startDate) {
        kind = "future"; // leading pad
      } else if (challengeDates.has(date)) {
        kind = "challenge";
      } else if (dailyDone.has(date)) {
        kind = "done";
      } else if (dailyPartial.has(date)) {
        kind = "drill";
      } else {
        kind = "empty";
      }
      cells.push({ date, kind, col, row });
    }
  }
  void padBefore;

  // Month labels: show when the first of a month appears in a column
  const monthCols: { col: number; label: string }[] = [];
  let lastMonth = "";
  for (const c of cells) {
    if (c.row === 0 && c.date.endsWith("-01")) {
      const lbl = monthLabel(c.date);
      if (lbl !== lastMonth) {
        monthCols.push({ col: c.col, label: lbl });
        lastMonth = lbl;
      }
    }
  }

  const CELL = 13; // px per cell
  const GAP = 2;
  const W = COLS * (CELL + GAP) - GAP;
  const H = ROWS * (CELL + GAP) - GAP;
  const TOP_PAD = 20; // space for month labels

  const DAYS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h2 className="app-h">Activity</h2>
        <span className="app-small text-ink-2">Last 12 months</span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <div className="inline-block min-w-0">
          {/* Month labels row */}
          <div className="relative mb-1" style={{ height: TOP_PAD, width: W }}>
            {monthCols.map(({ col, label }) => (
              <span
                key={col}
                className="app-micro absolute text-ink-3"
                style={{ left: col * (CELL + GAP), top: 4 }}
              >
                {label}
              </span>
            ))}
          </div>

          <div className="flex gap-0.5">
            {/* Day-of-week labels */}
            <div
              className="mr-1.5 flex flex-col justify-between"
              style={{ height: H }}
            >
              {DAYS.map((d, i) => (
                <span
                  key={i}
                  className="app-micro text-ink-3"
                  style={{ fontSize: 10, lineHeight: `${CELL}px` }}
                >
                  {d}
                </span>
              ))}
            </div>

            {/* Grid */}
            <svg
              width={W}
              height={H}
              aria-label="Activity over the last 12 months"
              role="img"
            >
              {cells.map(({ date, kind, col, row }) => {
                if (kind === "future") return null;
                const x = col * (CELL + GAP);
                const y = row * (CELL + GAP);
                const isToday = date === today;
                return (
                  <g key={date}>
                    <title>{date}{cellLabel(kind) ? ` · ${cellLabel(kind)}` : ""}</title>
                    <rect
                      x={x}
                      y={y}
                      width={CELL}
                      height={CELL}
                      rx={3}
                      fill={cellColor(kind)}
                      opacity={kind === "empty" ? 0.35 : 1}
                    />
                    {isToday && (
                      <rect
                        x={x}
                        y={y}
                        width={CELL}
                        height={CELL}
                        rx={3}
                        fill="none"
                        stroke="var(--ink)"
                        strokeWidth={1.5}
                      />
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Legend */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {(
              [
                ["challenge", "Challenge"],
                ["done", "Daily Set"],
                ["drill", "Partial set"],
                ["empty", "No activity"],
              ] as [DayKind, string][]
            ).map(([kind, label]) => (
              <span key={kind} className="flex items-center gap-1.5">
                <span
                  className="inline-block size-3 rounded-[3px]"
                  style={{
                    background: cellColor(kind),
                    opacity: kind === "empty" ? 0.35 : 1,
                  }}
                />
                <span className="app-micro text-ink-2">{label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ActivityGridSkeleton() {
  return (
    <div>
      <h2 className="app-h">Activity</h2>
      <div className="mt-4 h-[120px] animate-pulse rounded-panel bg-paper-sunk" />
    </div>
  );
}

// ─── Radar chart ─────────────────────────────────────────────────────────────

/**
 * Spider/radar chart of all 8 Skill Ratings. Gives an instant visual of
 * strengths and weaknesses. Used on the Skills page (PRG-02).
 */
export function SkillRadar() {
  const hydrated = useHydrated();
  const ratings = useRatings();
  if (!hydrated) return <div className="h-64 animate-pulse rounded-panel bg-paper-sunk" />;

  const N = skills.length;
  const CX = 180;
  const CY = 180;
  const R = 140;
  const MIN = 300;
  const MAX = 700;

  // Polygon points for a given level (0–1)
  function poly(level: number) {
    return skills.map((_, i) => {
      const angle = (i / N) * 2 * Math.PI - Math.PI / 2;
      const r = level * R;
      return [CX + r * Math.cos(angle), CY + r * Math.sin(angle)] as [number, number];
    });
  }

  const ratingPts = skills.map((s) => {
    const v = ratings.values[s.slug] ?? START_RATING;
    return Math.max(0, Math.min(1, (v - MIN) / (MAX - MIN)));
  });

  const userPts = skills.map((_, i) => {
    const angle = (i / N) * 2 * Math.PI - Math.PI / 2;
    const r = ratingPts[i] * R;
    return [CX + r * Math.cos(angle), CY + r * Math.sin(angle)] as [number, number];
  });

  const pStr = (pts: [number, number][]) => pts.map((p) => p.join(",")).join(" ");

  // Grid rings at 25%, 50%, 75%, 100%
  const rings = [0.25, 0.5, 0.75, 1];

  // Axis labels
  const labelPts = skills.map((s, i) => {
    const angle = (i / N) * 2 * Math.PI - Math.PI / 2;
    const r = R + 22;
    return { x: CX + r * Math.cos(angle), y: CY + r * Math.sin(angle), name: s.name };
  });

  const hasData = Object.keys(ratings.values).length > 0;

  return (
    <div className="rounded-panel border border-hairline bg-paper-raised p-5">
      <h3 className="app-h">Skill map</h3>
      <p className="app-small mt-1 text-ink-2">
        {hasData
          ? "Your Ratings across all 8 Skills."
          : "Complete a Challenge to see your Skill map."}
      </p>
      <div className="mt-4 flex justify-center">
        <svg
          viewBox="0 0 360 360"
          width={360}
          height={360}
          role="img"
          aria-label="Skill rating radar chart"
          className="max-w-full"
        >
          {/* Grid rings */}
          {rings.map((level) => (
            <polygon
              key={level}
              points={pStr(poly(level))}
              fill="none"
              stroke="var(--hairline-strong)"
              strokeWidth={1}
            />
          ))}

          {/* Axis lines */}
          {skills.map((_, i) => {
            const outer = poly(1)[i];
            return (
              <line
                key={i}
                x1={CX}
                y1={CY}
                x2={outer[0]}
                y2={outer[1]}
                stroke="var(--hairline-strong)"
                strokeWidth={1}
              />
            );
          })}

          {/* Baseline ring at START_RATING (500) */}
          <polygon
            points={pStr(poly(0.5))}
            fill="none"
            stroke="var(--hairline-strong)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />

          {/* User area */}
          {hasData && (
            <>
              <polygon
                points={pStr(userPts)}
                fill="var(--ink)"
                fillOpacity={0.07}
                stroke="var(--ink)"
                strokeWidth={2}
                strokeLinejoin="round"
              />
              {userPts.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={4} fill="var(--paper-raised)" stroke="var(--ink)" strokeWidth={2} />
              ))}
            </>
          )}

          {/* Labels */}
          {labelPts.map(({ x, y, name }, i) => {
            const short = name.split(" ").slice(0, 2).join("\n");
            const lines = short.split("\n");
            const anchor = x < CX - 10 ? "end" : x > CX + 10 ? "start" : "middle";
            const rating = ratings.values[skills[i].slug];
            return (
              <g key={i}>
                {lines.map((line, li) => (
                  <text
                    key={li}
                    x={x}
                    y={y + li * 14 - (lines.length - 1) * 7}
                    textAnchor={anchor}
                    fontSize={11}
                    fill="var(--ink-2)"
                    fontFamily="var(--font-sans)"
                  >
                    {line}
                  </text>
                ))}
                {rating !== undefined && (
                  <text
                    x={x}
                    y={y + lines.length * 14 - (lines.length - 1) * 7}
                    textAnchor={anchor}
                    fontSize={11}
                    fontWeight={600}
                    fill="var(--ink)"
                    fontFamily="var(--font-sans)"
                  >
                    {rating}
                  </text>
                )}
              </g>
            );
          })}

          {/* Center */}
          <circle cx={CX} cy={CY} r={3} fill="var(--hairline-strong)" />
        </svg>
      </div>

      {/* Ring legend */}
      <div className="mt-2 flex justify-center gap-6">
        <span className="app-micro flex items-center gap-1.5 text-ink-3">
          <span className="inline-block h-px w-5 border-t border-dashed border-hairline-strong" />
          Start (500)
        </span>
        <span className="app-micro flex items-center gap-1.5 text-ink-3">
          <span className="inline-block h-px w-5 border-t border-hairline-strong" />
          Grid (±25 pts)
        </span>
      </div>
    </div>
  );
}

// ─── Rating momentum strip ───────────────────────────────────────────────────

/**
 * Compact row showing which direction each Skill has moved in the last 30 days.
 * Up / down / flat, with the current rating. Links to each Skill detail page.
 */
export function RatingMomentum() {
  const hydrated = useHydrated();
  const ratings = useRatings();
  const now = useNow(false);
  if (!hydrated || !now) return null;

  const cutoff = now - 30 * 24 * 60 * 60 * 1000;

  const rows = skills.map((s) => {
    const current = ratings.values[s.slug];
    const hist = skillHistory(ratings.applied, s.slug);
    const recent = hist.filter((h) => (h.at ?? 0) >= cutoff);
    const delta = recent.reduce((sum, h) => sum + h.delta, 0);
    return { skill: s, current, delta, hasHistory: hist.length > 0 };
  });

  const hasAny = rows.some((r) => r.hasHistory);
  if (!hasAny) return null;

  function Arrow({ delta }: { delta: number }) {
    if (delta > 0)
      return (
        <svg width={14} height={14} viewBox="0 0 14 14" aria-label="Up" className="shrink-0">
          <path d="M7 11V3M4 6l3-3 3 3" stroke="var(--growth)" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    if (delta < 0)
      return (
        <svg width={14} height={14} viewBox="0 0 14 14" aria-label="Down" className="shrink-0">
          <path d="M7 3v8M4 8l3 3 3-3" stroke="var(--gives-up)" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    return (
      <svg width={14} height={14} viewBox="0 0 14 14" aria-label="Flat" className="shrink-0">
        <path d="M3 7h8" stroke="var(--ink-3)" strokeWidth={1.75} strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h2 className="app-h">Rating movement</h2>
        <span className="app-small text-ink-2">Last 30 days</span>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {rows.map(({ skill, current, delta, hasHistory }) => (
          <li key={skill.slug}>
            <Link
              href={`/progress/skills/${skill.slug}`}
              className="flex items-center justify-between gap-2 rounded-panel border border-hairline bg-paper-raised px-4 py-3 lift"
            >
              <span className="app-small truncate text-ink-2">{skill.name}</span>
              <span className="flex shrink-0 items-center gap-1.5">
                {hasHistory ? (
                  <>
                    <span className="tabular app-small font-semibold text-ink">
                      {current ?? START_RATING}
                    </span>
                    <Arrow delta={delta} />
                  </>
                ) : (
                  <span className="app-small text-ink-3">—</span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Streak anatomy card ─────────────────────────────────────────────────────

/**
 * Shows this week's days (Mon–Sun) as chips so the learner sees at a glance
 * which days they hit and which they missed. Pairs with the Activity grid.
 */
export function StreakAnatomy() {
  const hydrated = useHydrated();
  const now = useNow(false);
  const all = dailyStore.use();
  if (!hydrated || !now) return null;

  const today = localDate(now);
  const todayWd = (weekday(today) + 6) % 7; // 0 Mon … 6 Sun
  const weekStart = addDays(today, -todayWd);

  const done = new Set(
    Object.values(all)
      .filter((r) => r.completedDate)
      .map((r) => r.completedDate as string),
  );
  const started = new Set(
    Object.values(all)
      .filter((r) => !r.completedDate && r.step > 0)
      .map((r) => r.date),
  );

  const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];
  const days = DAY_LABELS.map((label, i) => {
    const date = addDays(weekStart, i);
    const isFuture = date > today;
    const isDone = done.has(date);
    const isStarted = started.has(date);
    const isToday = date === today;
    return { label, date, isFuture, isDone, isStarted, isToday };
  });

  return (
    <div className="rounded-panel border border-hairline bg-paper-raised px-5 py-4">
      <p className="app-small font-medium text-ink-2">This week</p>
      <div className="mt-3 flex gap-2">
        {days.map(({ label, date, isFuture, isDone, isStarted, isToday }) => {
          const base =
            "flex h-9 w-9 flex-col items-center justify-center rounded-full text-center transition-colors";
          const style = isDone
            ? `${base} bg-growth text-[var(--paper-raised)]`
            : isStarted
              ? `${base} bg-gives-up-soft text-[var(--gives-up)]`
              : isToday
                ? `${base} border-2 border-ink text-ink`
                : isFuture
                  ? `${base} text-ink-3`
                  : `${base} bg-paper-sunk text-ink-3`;
          return (
            <div key={date} className={style} aria-label={`${date}${isDone ? " (done)" : ""}`}>
              <span className="app-micro">{label}</span>
            </div>
          );
        })}
      </div>
      <p className="app-small mt-3 text-ink-2">
        {days.filter((d) => d.isDone).length} of 7 days done this week
      </p>
    </div>
  );
}

// ─── Weekly summary bar ───────────────────────────────────────────────────────

/**
 * Compact numbers: how many Drills, Lessons and Challenges this week.
 * Fast to read, reinforces the habit loop.
 */
export function WeeklySummary() {
  const hydrated = useHydrated();
  const now = useNow(false);
  const all = dailyStore.use();
  const attempts = useAttempts();
  if (!hydrated || !now) return null;

  const today = localDate(now);
  const todayWd = (weekday(today) + 6) % 7;
  const weekStart = addDays(today, -todayWd);

  const thisWeek = Object.values(all).filter((r) => r.date >= weekStart && r.date <= today);

  const drillsDone = thisWeek.reduce((n, r) => {
    return n + Object.keys(r.drillResults ?? {}).length;
  }, 0);
  const lessonsDone = thisWeek.filter((r) => r.step > 0).length;
  const challengesDone = Object.values(attempts).filter(
    (a) => a.submittedAt && localDate(a.submittedAt) >= weekStart,
  ).length;

  const stats: { label: string; value: number }[] = [
    { label: drillsDone === 1 ? "Drill" : "Drills", value: drillsDone },
    { label: lessonsDone === 1 ? "Lesson" : "Lessons", value: lessonsDone },
    { label: challengesDone === 1 ? "Challenge" : "Challenges", value: challengesDone },
  ];

  return (
    <div className="rounded-panel border border-hairline bg-paper-raised px-5 py-4">
      <p className="app-small font-medium text-ink-2">This week</p>
      <div className="mt-3 flex gap-6">
        {stats.map(({ label, value }) => (
          <div key={label}>
            <span className="tabular text-[22px] font-semibold leading-none text-ink">{value}</span>
            <span className="app-small ml-1.5 text-ink-2">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
