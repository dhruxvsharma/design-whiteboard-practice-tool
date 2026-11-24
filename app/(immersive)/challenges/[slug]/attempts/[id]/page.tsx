import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Simulator } from "@/components/app/simulator/simulator";
import { challenges, getChallenge } from "@/lib/challenges";

export function generateStaticParams() {
  // Attempt ids are created in the browser, so only the Challenge is known up front.
  return challenges.map((c) => ({ slug: c.slug, id: "new" }));
}

export default async function AttemptPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const challenge = getChallenge(slug);
  if (!challenge) notFound();
  return (
    <Suspense fallback={<p className="app-body p-10 text-ink-2">Loading your Attempt</p>}>
      <Simulator challenge={challenge} attemptId={id} />
    </Suspense>
  );
}
