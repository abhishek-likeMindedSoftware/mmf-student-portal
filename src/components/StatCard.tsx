import type { ReactNode } from 'react';
import type { Tone } from './tone';

/** A headline figure: icon chip on the left, label, big value and a supporting line. */
export function StatCard({ label, value, supporting, icon, tone }: { label: string; value: ReactNode; supporting?: ReactNode; icon?: string; tone?: Tone }) {
  return (
    <div className={`mmf-tile ${tone ? `tone-${tone}` : ''}`}>
      {icon && <span className="chip" aria-hidden="true"><i className={`bi bi-${icon}`} /></span>}
      <div className="body">
        <div className="label">{label}</div>
        <div className="value">{value}</div>
        {supporting && <div className="sub">{supporting}</div>}
      </div>
    </div>
  );
}
