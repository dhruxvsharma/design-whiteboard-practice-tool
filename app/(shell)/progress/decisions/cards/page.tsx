import { Suspense } from "react";
import { CardsList } from "@/components/app/cards-list";

export const metadata = { title: "Decision Cards · Design Decision Gym" };

export default function CardsPage() {
  return (
    <div className="max-w-[44rem]">
      <p className="app-body max-w-[34rem] text-ink-2">
        Every decision you have saved, with what it optimized for and what it gave up.
      </p>
      <div className="mt-6">
        <Suspense fallback={null}>
          <CardsList />
        </Suspense>
      </div>
    </div>
  );
}
