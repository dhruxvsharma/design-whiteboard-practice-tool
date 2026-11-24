import { PlanSwitch } from "@/components/app/plan";
import { RatingsSync } from "@/components/app/ratings-sync";
import { SectionTabs } from "@/components/app/section-tabs";
import { PageHeader } from "@/components/app/ui";

export default function ProgressLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <RatingsSync />
      <PageHeader title="Progress" description="Ratings, decisions and the habits behind them." />
      <div className="mt-6">
        <SectionTabs
          label="Progress"
          exact={["/progress"]}
          tabs={[
            { href: "/progress", label: "Overview" },
            { href: "/progress/skills", label: "Skills" },
            { href: "/progress/decisions", label: "Decisions" },
            { href: "/progress/journal", label: "Journal" },
            { href: "/progress/history", label: "History" },
          ]}
        />
      </div>
      <div className="mt-8">{children}</div>
      <PlanSwitch />
    </>
  );
}
