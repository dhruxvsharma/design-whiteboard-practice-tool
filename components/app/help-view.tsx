"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { useHydrated } from "@/lib/attempt";
import { createStore } from "@/lib/local-store";

type Feedback = { id: string; kind: string; text: string; at: number };
const feedbackStore = createStore<Feedback[]>("ddg:feedback:v1", []);
const support = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;

const faq: [string, string][] = [
  ["Why is there no single right answer?", "Product decisions are tradeoffs. Every option optimizes for something and gives something up. Critique and the Lessons look at your reasoning, not whether you picked the answer someone expected."],
  ["How does Critique work?", "It scores your questions, assumptions and write-up against five fixed criteria: problem framing, prioritization, tradeoffs, communication and feasibility awareness. It does not score how your sketch looks. When an AI key is set up an AI writes it. Without one, a basic rule-based check does, and the page says so."],
  ["How do Ratings move?", "Each Rubric criterion moves one Skill. A score of 3 holds your Rating, and each point above or below moves it by 10. The diagnostic sets your starting Ratings between 450 and 550."],
  ["How does XP work?", "XP rewards reasoning, not finishing. It comes from how well the Lesson step landed, whether each Drill names both what you optimized for and what you gave up, and practicing your weakest Skill."],
  ["What is a freeze?", "A freeze keeps your streak alive across one missed day. You earn one for every 7 days of streak and can hold two."],
  ["Where is my data?", "On this device, in your browser. Clearing site data erases it, so export a copy from Privacy and data if it matters. Accounts and sync come later."],
];

/** Help (ACC-05): answers to common questions and a way to send feedback. */
export function HelpView() {
  const hydrated = useHydrated();
  const list = feedbackStore.use();
  const [kind, setKind] = useState("Idea");
  const [text, setText] = useState("");
  if (!hydrated) return null;

  function save() {
    if (!text.trim()) return;
    feedbackStore.set((all) => [{ id: crypto.randomUUID(), kind, text: text.trim(), at: Date.now() }, ...all]);
    setText("");
  }
  const mail = (f: { kind: string; text: string }) =>
    `mailto:${support}?subject=${encodeURIComponent(`Decision Gym feedback: ${f.kind}`)}&body=${encodeURIComponent(f.text)}`;

  return (
    <div className="max-w-[44rem]">
      <section aria-labelledby="h-faq">
        <h2 id="h-faq" className="app-h">Common questions</h2>
        <div className="mt-4 grid gap-2">
          {faq.map(([q, a]) => (
            <details key={q} className="rounded-panel border border-hairline bg-paper-raised p-4">
              <summary className="app-body cursor-pointer font-medium">{q}</summary>
              <p className="app-body mt-3 text-ink-2">{a}</p>
            </details>
          ))}
        </div>
        <p className="app-small mt-4 text-ink-2">To flag a Critique as wrong or unhelpful, use Flag on the Critique page. That is where it can be looked at in context.</p>
      </section>

      <section className="mt-12" aria-labelledby="h-fb">
        <h2 id="h-fb" className="app-h">Send feedback</h2>
        <div className="mt-4 grid max-w-[36rem] gap-4">
          <div>
            <label htmlFor="fb-kind" className="app-small block text-ink-2">About</label>
            <select id="fb-kind" value={kind} onChange={(e) => setKind(e.target.value)} className="app-body mt-1 h-11 rounded-input border border-hairline-strong bg-paper-raised px-3 focus:border-ink">
              <option>Idea</option><option>Something is broken</option><option>A Lesson or Drill</option><option>Something else</option>
            </select>
          </div>
          <div>
            <label htmlFor="fb-text" className="app-small block text-ink-2">What would you like us to know?</label>
            <textarea id="fb-text" rows={4} value={text} onChange={(e) => setText(e.target.value)} className="app-body mt-1 w-full resize-y rounded-input border border-hairline-strong bg-paper-raised px-4 py-3 focus:border-ink" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={!text.trim()} onClick={save}>Save feedback</Button>
            {support && text.trim() && <a href={mail({ kind, text })} className="app-body font-medium underline underline-offset-4">Email it</a>}
          </div>
          <p className="app-small text-ink-2">
            {support
              ? "Feedback is saved on this device. Use Email it to send a copy to the team."
              : "Feedback is saved on this device for now. It has nowhere to go until a support address is set up (NEXT_PUBLIC_SUPPORT_EMAIL) or accounts exist."}
          </p>
        </div>

        {list.length > 0 && (
          <ul className="mt-8 grid max-w-[36rem] gap-3" aria-label="Saved feedback">
            {list.map((f) => (
              <li key={f.id} className="rounded-panel border border-hairline bg-paper-raised p-4">
                <p className="app-small text-ink-2">{f.kind} · {new Date(f.at).toLocaleDateString()}</p>
                <p className="app-body mt-1 whitespace-pre-wrap">{f.text}</p>
                <div className="mt-2 flex gap-4">
                  {support && <a href={mail(f)} className="app-small font-medium underline underline-offset-4">Email it</a>}
                  <button type="button" onClick={() => feedbackStore.set((all) => all.filter((x) => x.id !== f.id))} className="app-small font-medium text-ink-2 underline underline-offset-4 hover:text-ink">Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
