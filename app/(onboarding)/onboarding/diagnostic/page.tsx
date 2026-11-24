import { Suspense } from "react";
import { DiagnosticFlow } from "@/components/onboarding/diagnostic-flow";

export const metadata = { title: "Diagnostic · Design Decision Gym" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <DiagnosticFlow />
    </Suspense>
  );
}
