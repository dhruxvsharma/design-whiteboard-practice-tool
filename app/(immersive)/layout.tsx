import { OnboardingGate } from "@/components/app/onboarding-gate";
import { Surface } from "@/components/surface";

/** Immersive pages hide the primary navigation (IA 6.5). */
export default function ImmersiveLayout({ children }: { children: React.ReactNode }) {
  return (
    <Surface value="app" className="min-h-svh bg-paper">
      <OnboardingGate>{children}</OnboardingGate>
    </Surface>
  );
}
