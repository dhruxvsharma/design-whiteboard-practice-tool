import { notFound } from "next/navigation";
import { ChallengeStart } from "@/components/app/challenge-start";
import { challenges, getChallenge } from "@/lib/challenges";
import { skillName } from "@/lib/skills";

export function generateStaticParams() {
  return challenges.map((c) => ({ slug: c.slug }));
}

export default async function ChallengePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = getChallenge(slug);
  if (!c) notFound();

  const meta = [
    ["Round type", c.roundType],
    ["Track", c.track],
    ["Difficulty", c.difficulty],
    ["Written for", c.targetLevel],
    ["Time", `${c.minutes} minutes`],
  ];

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="max-w-[40rem]">
        <p className="app-small text-ink-2">Challenge</p>
        <h1 className="app-title mt-1 text-[40px]">{c.title}</h1>
        <p className="app-scenario mt-6">{c.prompt}</p>

        <h2 className="app-h mt-10">Constraints</h2>
        <ul className="app-body mt-3 grid gap-2">
          {c.constraints.map((x) => (
            <li key={x} className="flex gap-3 rounded-input border border-hairline bg-paper-raised px-4 py-3">
              <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-ink" />
              {x}
            </li>
          ))}
        </ul>

        <div className="mt-12">
          <ChallengeStart challenge={c} />
        </div>
      </div>

      <aside className="lg:sticky lg:top-10 lg:self-start" aria-label="About this Challenge">
        <dl className="rounded-panel border border-hairline bg-paper-raised p-5">
          {meta.map(([k, v], i) => (
            <div key={k} className={`flex items-baseline justify-between gap-4 py-3 ${i > 0 ? "border-t border-hairline" : "pt-0"}`}>
              <dt className="app-small text-ink-2">{k}</dt>
              <dd className="app-body font-medium">{v}</dd>
            </div>
          ))}
          <div className="border-t border-hairline pt-3">
            <dt className="app-small text-ink-2">Skills tested</dt>
            <dd className="mt-2 flex flex-wrap gap-1.5">
              {c.skills.map((s) => (
                <span key={s} className="app-micro rounded-pill bg-paper-sunk px-2.5 py-1 text-ink-2">{skillName(s)}</span>
              ))}
            </dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}
