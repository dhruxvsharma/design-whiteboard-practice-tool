import { CardDetail } from "@/components/app/decision-views";

export function generateStaticParams() {
  return [{ id: "x--x" }];
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CardDetail cardKey={decodeURIComponent(id)} />;
}
