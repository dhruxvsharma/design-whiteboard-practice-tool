import { Suspense } from "react";
import { ChallengeBrowser } from "@/components/app/challenge-browser";
import { PageHeader } from "@/components/app/ui";

export const metadata = { title: "Challenges · Design Decision Gym" };

export default function ChallengesPage() {
  return (
    <>
      <PageHeader title="Challenges" description="A full whiteboard round: ask questions, sketch, and write up your reasoning." />
      <div className="mt-8">
        <Suspense fallback={null}>
          <ChallengeBrowser />
        </Suspense>
      </div>
    </>
  );
}
