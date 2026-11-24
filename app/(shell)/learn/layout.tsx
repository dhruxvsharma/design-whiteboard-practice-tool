import { SectionTabs } from "@/components/app/section-tabs";
import { PageHeader } from "@/components/app/ui";

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageHeader title="Learn" description="Short Lessons and Drills, ordered by the Skills you need most." />
      <div className="mt-6">
        <SectionTabs
          label="Learn"
          exact={["/learn"]}
          tabs={[
            { href: "/learn", label: "Skill path" },
            { href: "/learn/lessons", label: "All Lessons" },
            { href: "/learn/drills", label: "All Drills" },
          ]}
        />
      </div>
      <div className="mt-8">{children}</div>
    </>
  );
}
