/** Shown on every page that displays placeholder Perspectives (PE-4). */
export function PlaceholderBanner() {
  return (
    <div className="rounded-panel border border-dashed border-hairline-strong bg-paper-raised p-4">
      <p className="app-body font-medium">Placeholder answers</p>
      <p className="app-small mt-1 text-ink-2">
        These Perspectives were written by AI so this page can be built and tested. They are not real
        designers&apos; answers. Recruited designers at each level, labeled by level and domain, will
        replace them.
      </p>
    </div>
  );
}
