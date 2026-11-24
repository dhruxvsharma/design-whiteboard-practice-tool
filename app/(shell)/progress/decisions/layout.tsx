import { SectionTabs } from "@/components/app/section-tabs";

export default function DecisionsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SectionTabs
        label="Decisions"
        exact={["/progress/decisions"]}
        tabs={[
          { href: "/progress/decisions", label: "Decision Profile" },
          { href: "/progress/decisions/tradeoff-map", label: "Tradeoff Map" },
          { href: "/progress/decisions/cards", label: "Decision Cards" },
          { href: "/progress/decisions/calibration", label: "Calibration" },
        ]}
      />
      <div className="mt-8">{children}</div>
    </>
  );
}
