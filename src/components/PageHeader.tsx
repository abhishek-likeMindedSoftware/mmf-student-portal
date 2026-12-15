import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NAV_GROUPS } from '../layout/navConfig';

export interface Crumb { label: string; to?: string }

/** Every page starts here. It renders the page's only h1 (plan 5.3). */
/** The nav item (and its group) whose route best matches the current path, so each page gets the icon and colour of its menu entry. */
function useSection() {
  const { pathname } = useLocation();
  let best: { icon: string; tone: string; len: number } | null = null;
  for (const g of NAV_GROUPS) for (const i of g.items) {
    const hit = i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(i.to + '/');
    if (hit && (!best || i.to.length > best.len)) best = { icon: i.icon, tone: 'blue', len: i.to.length };
  }
  return best;
}

export function PageHeader({ title, subtitle, breadcrumbs, actions }: { title: string; subtitle?: ReactNode; breadcrumbs?: Crumb[]; actions?: ReactNode }) {
  const section = useSection();
  return (
    <header className="mmf-pagehead">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb">
          <ol className="breadcrumb small mb-2">
            {breadcrumbs.map((c, i) => (
              <li key={c.label} className={`breadcrumb-item ${i === breadcrumbs.length - 1 ? 'active' : ''}`} aria-current={i === breadcrumbs.length - 1 ? 'page' : undefined}>
                {c.to ? <Link to={c.to}>{c.label}</Link> : c.label}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
        <div className={`titlerow ${section ? `tone-${section.tone}` : ''}`}>
          {section && <span className="titleicon" aria-hidden="true"><i className={`bi bi-${section.icon}`} /></span>}
          <div>
            <h1 className="mb-0" tabIndex={-1} id="page-title">{title}</h1>
            {subtitle && <div className="sub">{subtitle}</div>}
          </div>
        </div>
        {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}
