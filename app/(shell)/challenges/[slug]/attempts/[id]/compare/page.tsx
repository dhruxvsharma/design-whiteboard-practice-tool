import { notFound } from "next/navigation";
import { CompareView } from "@/components/app/compare-view";
import { challenges, getChallenge } from "@/lib/challenges";

export function generateStaticParams() {
  return challenges.map((c) => ({ slug: c.slug, id: "new" }));
}

export default async function Page({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const challenge = getChallenge(slug);
  if (!challenge) notFound();
  return <CompareView challenge={challenge} attemptId={id} />;
}
