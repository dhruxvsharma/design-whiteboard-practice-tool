import { AppNav } from "@/components/app/app-nav";
import { OnboardingGate } from "@/components/app/onboarding-gate";
import { BrowserNotifier } from "@/components/app/reminders";
import { Surface } from "@/components/surface";

export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <Surface value="app" className="min-h-svh bg-paper md:pl-60">
      <AppNav />
      <BrowserNotifier />
      <main className="mx-auto max-w-[64rem] px-6 pb-28 pt-10 md:pb-16 md:pt-14">
        <OnboardingGate>{children}</OnboardingGate>
      </main>
    </Surface>
  );
}
