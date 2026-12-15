import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useNavCountsQuery } from '../api';
import { NAV_GROUPS } from './navConfig';

/** The left navigation on desktop: a white rail with a student card, grouped links and count badges (from GET /portal/nav-counts). */
export function NavMenu({ open }: { open: boolean }) {
  const { t } = useTranslation();
  const counts = useNavCountsQuery(undefined, { pollingInterval: 30_000 }).data;
  return (
    <nav className={`mmf-sidenav d-none d-md-flex ${open ? '' : 'collapsed'}`} aria-label={t('nav.main', 'Main')}>
      <div className="mmf-sidenav-in">
      {NAV_GROUPS.map(g => (
        <div className="mmf-nav-group" key={g.key}>
          <div className="mmf-nav-group-label">{t(`nav.group.${g.key}`, g.label)}</div>
          <ul className="list-unstyled mb-0">
            {g.items.map(i => {
              const n = i.count ? counts?.[i.count] : 0;
              return (
                <li key={i.to}>
                  <NavLink to={i.to} end={i.end} className="mmf-navlink" title={open ? undefined : t(i.key, i.label)}>
                    <i className={`bi bi-${i.icon}`} aria-hidden="true" />
                    <span className="mmf-navlabel flex-grow-1">{t(i.key, i.label)}</span>
                    {!!n && <span className="mmf-count">{n}<span className="visually-hidden"> {t('nav.new', 'new')}</span></span>}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      </div>
    </nav>
  );
}
