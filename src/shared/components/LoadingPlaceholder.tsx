/**
 * A shimmering stand-in for content that is on its way. `card` (default) draws a white card with a heading bar and `lines` rows;
 * `plain` draws just the rows, for use inside something that already is a card.
 */
export function LoadingPlaceholder({ lines = 3, variant = 'card' }: { lines?: number; variant?: 'card' | 'plain' }) {
  const rows = Array.from({ length: lines }, (_, i) => <span key={i} className="mmf-skel-bar" style={{ width: `${96 - ((i * 17) % 46)}%`, animationDelay: `${i * 90}ms` }} />);
  return (
    <div className={variant === 'card' ? 'mmf-skel-card' : 'mmf-skel-plain'} role="status" aria-live="polite" aria-busy="true">
      <span className="visually-hidden">Loading</span>
      {variant === 'card' && <span className="mmf-skel-bar head" />}
      {rows}
    </div>
  );
}
