import { SectionTabs } from "@/components/app/section-tabs";
import { PageHeader } from "@/components/app/ui";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageHeader title="Account" description="Your profile, plan and notifications." />
      <div className="mt-6">
        <SectionTabs
          label="Account"
          tabs={[
            { href: "/account/profile", label: "Profile" },
            { href: "/account/plan", label: "Plan and billing" },
            { href: "/account/notifications", label: "Notifications" },
            { href: "/account/privacy", label: "Privacy and data" },
            { href: "/account/help", label: "Help" },
          ]}
        />
      </div>
      <div className="mt-8 max-w-[44rem]">{children}</div>
    </>
  );
}
