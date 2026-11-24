import { notFound } from "next/navigation";
import { SkillDetail } from "@/components/app/skills-views";
import { skills } from "@/lib/skills";

export function generateStaticParams() {
  return skills.map((s) => ({ skill: s.slug }));
}

export default async function SkillPage({ params }: { params: Promise<{ skill: string }> }) {
  const { skill } = await params;
  const found = skills.find((s) => s.slug === skill);
  if (!found) notFound();
  return <SkillDetail slug={found.slug} />;
}
