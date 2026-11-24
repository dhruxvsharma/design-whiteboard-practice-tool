import { notFound } from "next/navigation";
import { PerspectivesView } from "@/components/app/perspectives-view";
import { challenges, getChallenge } from "@/lib/challenges";

export function generateStaticParams() {
  return challenges.map((c) => ({ slug: c.slug, id: "new" }));
}

export default async function Page({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const challenge = getChallenge(slug);
  if (!challenge) notFound();
  return <PerspectivesView challenge={challenge} attemptId={id} />;
}
