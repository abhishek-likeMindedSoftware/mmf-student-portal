import type { ReactNode } from 'react';
import type { Tone } from './tone';

interface Props { title?: string; description?: string; headerActions?: ReactNode; footer?: ReactNode; nested?: boolean; accent?: boolean; tone?: Tone; icon?: string; className?: string; children: ReactNode }

/** The container for everything on a page. `accent` adds the orange border: one per page, on the main call to action. */
export function SectionCard({ title, description, headerActions, footer, nested, accent, tone, icon, className = '', children }: Props) {
  return (
    <section className={`card h-100 ${accent ? 'card-accent' : ''} ${tone ? `tone-${tone}` : ''} ${nested ? 'bg-light' : ''} ${className}`}>
      {(title || headerActions) && (
        <div className="card-header bg-transparent d-flex justify-content-between align-items-center gap-2">
          <h2 className="h6 mb-0 fw-semibold d-flex align-items-center gap-2">{icon && <span className="mmf-cardicon" aria-hidden="true"><i className={`bi bi-${icon}`} /></span>}{title}</h2>
          {headerActions}
        </div>
      )}
      <div className="card-body">
        {description && <p className="text-secondary small">{description}</p>}
        {children}
      </div>
      {footer && <div className="card-footer bg-transparent">{footer}</div>}
    </section>
  );
}
