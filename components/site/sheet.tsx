/**
 * The ruled sheet the page sits on below the hero (globals.css, .sx).
 *
 * Band: a strip of hatching between two sections, the full width of the
 * page, with ruler ticks along its foot between the rails.
 * Label: the small numbered mark that opens a section's header, "(01) The round".
 */
export function Band() {
  return (
    <div className="sx-band" aria-hidden>
      <span className="sx-ticks" />
    </div>
  );
}

export function Label({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p className="sx-label">
      <span className="sx-num">
        <span className="sx-paren" aria-hidden>(</span>
        {n}
        <span className="sx-paren" aria-hidden>)</span>
      </span>
      <span className="sx-name">{children}</span>
    </p>
  );
}
