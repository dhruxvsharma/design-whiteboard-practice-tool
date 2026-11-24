/**
 * The highlighted pair (docs/design.md 9.5).
 * Always shown as a pair: Optimizes first, GivesUp second.
 * Differ by underline style and dot fill, not only color.
 */
export function Optimizes({ children }: { children: React.ReactNode }) {
  return <span className="hl-opt">{children}</span>;
}

export function GivesUp({ children }: { children: React.ReactNode }) {
  return <span className="hl-give">{children}</span>;
}
