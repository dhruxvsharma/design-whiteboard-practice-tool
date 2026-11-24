"use client";

import { RetakeButton } from "@/components/onboarding/retake-button";
import { goals, type Goal } from "@/lib/diagnostic";
import { useHydrated } from "@/lib/attempt";
import { onboardingStore, patchOnboarding } from "@/lib/onboarding-store";

const experience = ["Student", "0 to 2 years", "2 to 5 years", "5 or more years"];

/** Account profile (ACC-01): name, goal and level of experience. Saved as you type, on this device. */
export function AccountProfile() {
  const hydrated = useHydrated();
  const s = onboardingStore.use();
  if (!hydrated) return null;
  const field = "app-body mt-2 h-12 w-full rounded-input border border-hairline-strong bg-paper-raised px-4 focus:border-ink";
  return (
    <div className="max-w-[36rem]">
      <p className="app-body text-ink-2">Your goal only changes what we suggest first. Everything is saved on this device.</p>

      <div className="mt-8 grid gap-8">
        <div>
          <label htmlFor="p-name" className="app-h block">Name</label>
          <input id="p-name" value={s.name ?? ""} onChange={(e) => patchOnboarding({ name: e.target.value })} className={field} autoComplete="name" />
        </div>

        <fieldset>
          <legend className="app-h">Goal</legend>
          <div className="mt-3 grid gap-2">
            {goals.map((g) => {
              const on = s.goal === g.id;
              return (
                <label key={g.id} className={`block cursor-pointer rounded-panel bg-paper-raised p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${on ? "border-[1.5px] border-ink" : "border border-hairline hover:border-hairline-strong"}`}>
                  <input type="radio" name="goal" checked={on} onChange={() => patchOnboarding({ goal: g.id as Goal })} className="sr-only-text" />
                  <span className="app-body block font-medium">{g.label}</span>
                  <span className="app-small block text-ink-2">{g.text}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor="p-exp" className="app-h block">Level of experience</label>
          <select id="p-exp" value={s.experience ?? ""} onChange={(e) => patchOnboarding({ experience: e.target.value })} className={field}>
            <option value="">Not set</option>
            {experience.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>

        <div className="border-t border-hairline pt-6">
          <p className="app-h">Diagnostic</p>
          <p className="app-small mt-1 text-ink-2">
            {s.completedAt ? `Taken ${new Date(s.completedAt).toLocaleDateString()}${s.retakes ? `, retaken ${s.retakes} ${s.retakes === 1 ? "time" : "times"}` : ""}. ` : ""}
            Retaking re-estimates the Skills a Critique has not scored yet. Earned Ratings stay.
          </p>
          <div className="mt-3"><RetakeButton /></div>
        </div>
      </div>
    </div>
  );
}
