import type { ReactNode } from 'react';

/** Nothing to show yet: a soft icon, one plain sentence and, when there is one, the next action. */
export function EmptyState({ icon = 'inbox', message, action }: { icon?: string; message: string; action?: ReactNode }) {
  return (
    <div className="d-flex flex-column align-items-center text-center py-5 px-3" style={{ color: 'var(--mmf-muted)' }}>
      <span className="d-grid mb-3" style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--blue-100)', color: 'var(--mmf-primary)', placeItems: 'center', fontSize: '1.7rem' }}>
        <i className={`bi bi-${icon}`} aria-hidden="true" />
      </span>
      <p className="mb-3" style={{ maxWidth: '46ch' }}>{message}</p>
      {action}
    </div>
  );
}
