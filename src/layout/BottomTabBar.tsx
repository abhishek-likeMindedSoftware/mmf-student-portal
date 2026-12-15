import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { createPortal } from 'react-dom';
import { useNavCountsQuery } from '../api';
import { useOverlay } from '../components/useOverlay';
import { MORE_ITEMS, TAB_ITEMS } from './navConfig';

function MoreOffcanvas({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const counts = useNavCountsQuery().data;
  const ref = useOverlay<HTMLDivElement>(open, onClose);
  if (!open) return null;
  return createPortal(
    <>
      <div className="offcanvas-backdrop fade show" role="presentation" onClick={onClose} />
      <div ref={ref} className="offcanvas offcanvas-bottom show" role="dialog" aria-modal="true" aria-label={t('nav.more', 'More')} tabIndex={-1} style={{ height: 'auto', maxHeight: '80vh' }}>
        <div className="offcanvas-header"><h2 className="offcanvas-title h5">{t('nav.more', 'More')}</h2><button type="button" className="btn-close" aria-label={t('common.close', 'Close')} onClick={onClose} /></div>
        <ul className="list-group list-group-flush offcanvas-body p-0">
          {MORE_ITEMS.map(i => (
            <li key={i.to} className="list-group-item p-0">
              <NavLink to={i.to} onClick={onClose} className="d-flex align-items-center gap-3 p-3 text-decoration-none">
                <i className={`bi bi-${i.icon}`} aria-hidden="true" />{t(i.key, i.label)}
                {i.count && !!counts?.[i.count] && <span className="badge rounded-pill text-bg-danger ms-auto">{counts[i.count]}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </>,
    document.body,
  );
}

/** Phones (under 768px): Home, My Offers, Claim, Checklist and More (plan 5.2). */
export function BottomTabBar() {
  const { t } = useTranslation();
  const [more, setMore] = useState(false);
  const counts = useNavCountsQuery().data;
  return (
    <>
      <nav className="mmf-tabbar d-md-none" aria-label={t('nav.tabs', 'Quick links')}>
        {TAB_ITEMS.map(i => (
          <NavLink key={i.to} to={i.to} end={i.end} className="mmf-tab">
            <i className={`bi bi-${i.icon}`} aria-hidden="true" />
            <span>{t(i.key, i.label)}</span>
            {i.count && !!counts?.[i.count] && <span className="badge rounded-pill text-bg-danger mmf-tab-badge">{counts[i.count]}</span>}
          </NavLink>
        ))}
        <button type="button" className="mmf-tab" onClick={() => setMore(true)} aria-haspopup="dialog"><i className="bi bi-three-dots" aria-hidden="true" /><span>{t('nav.more', 'More')}</span></button>
      </nav>
      <MoreOffcanvas open={more} onClose={() => setMore(false)} />
    </>
  );
}
