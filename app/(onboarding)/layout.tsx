import { Surface } from "@/components/surface";

/** Onboarding (IA 7.2) sits outside the gate, so a new learner can reach it. */
export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <Surface value="app" className="min-h-svh bg-paper">{children}</Surface>;
}
