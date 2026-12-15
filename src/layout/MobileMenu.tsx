import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLogoutMutation } from '../api';
import { landingPathFor, useAuth } from '../app/hooks';
import { Menu } from '../components/Menu';
import { DisplaySettings, LanguageList } from './menus';

/**
 * On a phone the whole header collapses into this one button so the brand name always has room: sign in or go to the portal, help and
 * notifications, language, display settings and the account, all in one dropdown. From the "sm" width up the usual header is shown instead.
 */
export function MobileMenu({ student, unread, guestActions }: { student: boolean; unread?: number; guestActions?: boolean }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { user, endSession } = useAuth();
  const [logout] = useLogoutMutation();
  const signOut = async () => { await logout(); endSession(); nav('/login'); };
  const go = (to: string, close: () => void) => { close(); nav(to); };
  return (
    <Menu label={t('nav.menu', 'Menu')}
      trigger={<><i className="bi bi-list" aria-hidden="true" />{student && !!unread && <span className="badge rounded-pill text-bg-danger position-absolute" style={{ top: 2, right: 0, fontSize: '0.65rem' }}>{unread}<span className="visually-hidden"> {t('nav.unread', 'unread')}</span></span>}</>}>
      {close => (
        <div style={{ maxHeight: 'calc(100vh - 96px)', overflowY: 'auto', minWidth: 'min(300px, calc(100vw - 32px))' }}>
          {guestActions && !user && <Link to="/login" className="btn btn-primary w-100 mb-2" onClick={close}>{t('landing.signIn', 'Sign in')}</Link>}
          {guestActions && user && <Link to={landingPathFor(user)} className="btn btn-primary w-100 mb-2" onClick={close}>{t('landing.continue', 'Go to my portal')}</Link>}
          {student && (
            <div className="mb-2">
              <button type="button" className="dropdown-item" onClick={() => go('/portal/notifications', close)}><i className="bi bi-bell me-2" aria-hidden="true" />{t('nav.notifications', 'Notifications')}{!!unread && <span className="badge rounded-pill text-bg-danger ms-2">{unread}</span>}</button>
              <button type="button" className="dropdown-item" onClick={() => go('/portal/help', close)}><i className="bi bi-question-circle me-2" aria-hidden="true" />{t('nav.help', 'Help')}</button>
              <button type="button" className="dropdown-item" onClick={() => go('/portal/profile', close)}><i className="bi bi-person-circle me-2" aria-hidden="true" />{t('nav.profile', 'My Profile')}</button>
            </div>
          )}
          <hr className="dropdown-divider" />
          <div className="px-2 pt-1 fw-semibold small text-secondary">{t('a11y.language', 'Language')}</div>
          <LanguageList close={close} />
          <hr className="dropdown-divider" />
          <div className="px-2 pt-1 fw-semibold small text-secondary">{t('a11y.display', 'Display settings')}</div>
          <DisplaySettings />
          {user && (
            <>
              <hr className="dropdown-divider" />
              <div className="px-2 small"><strong className="d-block">{user.displayName}</strong><span className="text-secondary">{user.email}</span></div>
              <button type="button" className="dropdown-item mt-1" onClick={() => { close(); void signOut(); }}><i className="bi bi-box-arrow-right me-2" aria-hidden="true" />{t('nav.signOut', 'Sign out')}</button>
            </>
          )}
        </div>
      )}
    </Menu>
  );
}
