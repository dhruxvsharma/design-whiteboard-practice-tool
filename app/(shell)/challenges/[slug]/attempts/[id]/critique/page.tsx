import { notFound } from "next/navigation";
import { CritiqueView } from "@/components/app/critique-view";
import { challenges, getChallenge } from "@/lib/challenges";

export function generateStaticParams() {
  return challenges.map((c) => ({ slug: c.slug, id: "new" }));
}

export default async function CritiquePage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const challenge = getChallenge(slug);
  if (!challenge) notFound();
  return <CritiqueView challenge={challenge} attemptId={id} />;
}
