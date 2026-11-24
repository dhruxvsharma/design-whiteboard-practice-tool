import { JournalDetail } from "@/components/app/journal-views";

export function generateStaticParams() {
  return [{ id: "x" }];
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <JournalDetail id={id} />;
}
