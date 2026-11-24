import { notFound } from "next/navigation";
import { SessionReport } from "@/components/app/session-report";
import { challenges, getChallenge } from "@/lib/challenges";

export function generateStaticParams() {
  return challenges.map((c) => ({ slug: c.slug, id: "new" }));
}

export default async function ReportPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const challenge = getChallenge(slug);
  if (!challenge) notFound();
  return <SessionReport challenge={challenge} attemptId={id} />;
}
