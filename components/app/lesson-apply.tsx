"use client";

import { Button } from "@/components/button";
import type { LessonProgress } from "@/lib/lesson-store";
import type { PickApply, SliderApply, SortApply } from "@/lib/lessons";

type Props<A> = {
  apply: A;
  progress: LessonProgress;
  save: (patch: Partial<LessonProgress>) => void;
};

/** Sort each item into one of two buckets, then check (LE-2). */
export function SortStep({ apply, progress, save }: Props<SortApply>) {
  const placed = progress.placed ?? {};
  const all = apply.items.every((i) => placed[i.id] !== undefined);
  const matches = apply.items.filter((i) => placed[i.id] === i.bucket).length;

  return (
    <div>
      <p className="app-scenario">{apply.instruction}</p>
      <ul className="mt-5 grid gap-2">
        {apply.items.map((item) => {
          const mine = placed[item.id];
          const off = progress.checked && mine !== item.bucket;
          return (
            <li key={item.id} className="rounded-panel border border-hairline bg-paper-raised p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="app-body font-medium">{item.label}</span>
                <div role="radiogroup" aria-label={item.label} className="inline-flex rounded-pill border border-hairline bg-paper p-0.5">
                  {apply.buckets.map((name, b) => (
                    <button
                      key={name}
                      type="button"
                      role="radio"
                      aria-checked={mine === b}
                      disabled={progress.checked}
                      onClick={() => save({ placed: { ...placed, [item.id]: b as 0 | 1 } })}
                      className={`rounded-pill px-3.5 py-1.5 text-[14px] font-medium transition-colors duration-150 ${
                        mine === b ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              {off && (
                <p className="app-small mt-1.5 text-ink-2">In this scenario: {apply.buckets[item.bucket]}</p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-4 min-h-[2.75rem]" aria-live="polite">
        {progress.checked ? (
          <p className="app-body font-medium">
            {matches} of {apply.items.length} match the scenario.
          </p>
        ) : (
          <Button variant="secondary" disabled={!all} onClick={() => save({ checked: true })}>
            Check
          </Button>
        )}
      </div>
    </div>
  );
}

/** Pick one option; feedback appears and the best fit is marked (LE-2). */
export function PickStep({ apply, progress, save }: Props<PickApply>) {
  const picked = progress.picked;
  const chosen = apply.options.find((o) => o.id === picked);
  return (
    <div>
      <p className="app-scenario">{apply.instruction}</p>
      <ul className="mt-5 grid gap-2">
        {apply.options.map((o) => {
          const on = picked === o.id;
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={picked !== undefined}
                aria-pressed={on}
                onClick={() => save({ picked: o.id })}
                className={`flex w-full items-center justify-between gap-3 rounded-panel bg-paper-raised p-4 text-left transition-colors ${
                  on ? "border-[1.5px] border-ink" : "border border-hairline hover:border-hairline-strong"
                } ${picked !== undefined && !on ? "opacity-70" : ""}`}
              >
                <span className="app-body">{o.label}</span>
                {picked !== undefined && o.best && (
                  <span className="app-micro shrink-0 rounded-pill border border-hairline-strong px-2.5 py-0.5">Best fit</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 min-h-[3.5rem]" aria-live="polite">
        {chosen && <p className="app-body">{chosen.feedback}</p>}
      </div>
    </div>
  );
}

/** Drag a value, then check it against the scenario's arithmetic (LE-2). */
export function SliderStep({ apply, progress, save }: Props<SliderApply>) {
  const value = progress.value ?? apply.start;
  const text = progress.checked
    ? value === apply.answer ? apply.exact : value < apply.answer ? apply.below : apply.above
    : "";
  const fill = ((value - apply.min) / (apply.max - apply.min)) * 100;
  const fmt = (n: number) => `${apply.prefix}${n.toLocaleString("en-US")}`;
  return (
    <div>
      <p className="app-scenario">{apply.instruction}</p>
      <p className="tabular mt-6 text-center font-serif text-[56px] leading-none" aria-hidden>{fmt(value)}</p>
      <input
        type="range"
        min={apply.min}
        max={apply.max}
        step={apply.step}
        value={value}
        disabled={progress.checked}
        aria-label={apply.instruction}
        aria-valuetext={fmt(value)}
        onChange={(e) => save({ value: Number(e.target.value) })}
        className="confidence mt-4"
        style={{ ["--fill" as string]: `${fill}%` }}
      />
      <div className="app-small tabular flex justify-between text-ink-2" aria-hidden>
        <span>{fmt(apply.min)}</span>
        <span>{fmt(apply.max)}</span>
      </div>
      <div className="mt-5 min-h-[4.5rem]" aria-live="polite">
        {progress.checked ? (
          <p className="app-body">{text}</p>
        ) : (
          <Button variant="secondary" onClick={() => save({ checked: true, value })}>
            Check
          </Button>
        )}
      </div>
    </div>
  );
}
