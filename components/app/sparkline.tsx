/** A small line of a Skill's Rating over time. Decorative; the numbers are shown beside it. */
export function Sparkline({ values, width = 120, height = 32 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) {
    return <span className="app-small text-ink-3">No history yet</span>;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (width - 6) + 3, height - 4 - ((v - min) / span) * (height - 8)]);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="shrink-0">
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="3" fill="var(--ink)" />
    </svg>
  );
}

/** A larger Rating chart for the Skill detail page, with start and end values labeled. */
export function RatingChart({ values, label }: { values: number[]; label: string }) {
  const w = 640;
  const h = 180;
  if (values.length < 2) return null;
  const min = Math.min(...values) - 5;
  const max = Math.max(...values) + 5;
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (w - 40) + 20, h - 24 - ((v - min) / span) * (h - 48)]);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="w-full rounded-panel border border-hairline bg-paper-raised">
      <line x1="20" x2={w - 20} y1={h - 24} y2={h - 24} stroke="var(--hairline-strong)" />
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="var(--paper-raised)" stroke="var(--ink)" strokeWidth="2" />
      ))}
      <text x="20" y="16" fontSize="13" fill="var(--ink-2)">{Math.round(values[0])}</text>
      <text x={w - 20} y="16" fontSize="13" fill="var(--ink)" textAnchor="end" fontWeight="600">{Math.round(values[values.length - 1])}</text>
    </svg>
  );
}
