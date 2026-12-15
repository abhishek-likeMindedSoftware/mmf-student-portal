/** Shimmering stand-ins for a grid of college cards. */
export function CardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="row g-3" role="status" aria-busy="true" aria-live="polite">
      <span className="visually-hidden">Loading</span>
      {Array.from({ length: count }, (_, i) => (
        <div className="col-md-6 col-xl-4" key={i}>
          <div className="mmf-skel-card p-0 overflow-hidden" style={{ gap: 0 }}>
            <span className="mmf-skel-bar" style={{ height: 104, borderRadius: 0 }} />
            <div className="p-3 pt-4" style={{ display: 'grid', gap: 10 }}>
              <span className="mmf-skel-bar" style={{ width: '55%', height: 16 }} />
              <span className="mmf-skel-bar" style={{ width: '40%' }} />
              <span className="mmf-skel-bar" style={{ width: '30%', height: 22, borderRadius: 11 }} />
            </div>
            <span className="mmf-skel-bar" style={{ height: 60, borderRadius: 0 }} />
          </div>
        </div>
      ))}
    </div>
  );
}
