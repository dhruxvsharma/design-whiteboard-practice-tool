"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/button";
import { patchOnboarding } from "@/lib/onboarding-store";

/** Retake the diagnostic (ON-6): clears the answers, keeps the earlier results until the new run is finished. */
export function RetakeButton({ variant = "secondary" }: { variant?: "secondary" | "text" }) {
  const router = useRouter();
  return (
    <Button
      variant={variant}
      onClick={() => {
        patchOnboarding({ answers: {} });
        router.push("/onboarding/diagnostic?step=1&retake=1");
      }}
    >
      Retake the diagnostic
    </Button>
  );
}
