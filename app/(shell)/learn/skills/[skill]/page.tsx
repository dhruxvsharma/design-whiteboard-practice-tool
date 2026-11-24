import { notFound } from "next/navigation";
import { LearnSkill } from "@/components/app/learn-views";
import { skills } from "@/lib/skills";

export function generateStaticParams() {
  return skills.map((s) => ({ skill: s.slug }));
}

export default async function Page({ params }: { params: Promise<{ skill: string }> }) {
  const { skill } = await params;
  const found = skills.find((s) => s.slug === skill);
  if (!found) notFound();
  return <LearnSkill slug={found.slug} />;
}
