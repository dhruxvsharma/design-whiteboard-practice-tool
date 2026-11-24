import { notFound } from "next/navigation";
import { DrillPlayer } from "@/components/app/drill-player";
import { drills, getDrill, nextDrill } from "@/lib/drills";

export function generateStaticParams() {
  return drills.map((d) => ({ slug: d.slug }));
}

export default async function DrillPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const drill = getDrill(slug);
  if (!drill) notFound();
  return <DrillPlayer drill={drill} nextSlug={nextDrill(slug).slug} />;
}
