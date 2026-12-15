import { BrandLockup } from '@shared';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useNavCountsQuery } from '../api';
import { landingPathFor, useAuth } from '../app/hooks';
import { AvatarMenu } from './AvatarMenu';
import { MobileMenu } from './MobileMenu';
import { AccessibilityMenu, LanguageMenu } from './menus';

interface Props { student: boolean; onToggleNav?: () => void; navOpen?: boolean; guestActions?: boolean }

/** The 60px header: menu button, seal and name, then language, display settings, help, notifications and the account menu. */
export function TopBar({ student, onToggleNav, navOpen, guestActions }: Props) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const unread = useNavCountsQuery(undefined, { skip: !student }).data?.notifications;
  return (
    <header className="mmf-header">
      {student && onToggleNav && (
        <button type="button" className="mmf-iconbtn d-none d-md-grid" onClick={onToggleNav} aria-expanded={navOpen} aria-label={navOpen ? t('nav.collapse', 'Hide navigation') : t('nav.expand', 'Show navigation')}>
          <i className="bi bi-list fs-4" aria-hidden="true" />
        </button>
      )}
      <Link to="/" className="mmf-lockup-link" aria-label={t('nav.home', 'MyMassFuture home')}><BrandLockup agency={t('brand.agency', 'Department of Higher Education')} size={38} /></Link>
      <span className="mmf-spacer" />
      {/* A phone gets one menu button; everything below lives inside it. */}
      <div className="d-sm-none"><MobileMenu student={student} unread={unread} guestActions={guestActions} /></div>
      <div className="d-none d-sm-flex align-items-center gap-1">
        <LanguageMenu />
        <AccessibilityMenu />
        {guestActions && !user && (
          <>
            <Link to="/login" className="btn btn-primary ms-2">{t('landing.signIn', 'Sign in')}</Link>
          </>
        )}
        {guestActions && user && <Link to={landingPathFor(user)} className="btn btn-primary ms-2">{t('landing.continue', 'Go to my portal')}</Link>}
        {student && (
          <>
            <Link to="/portal/help" className="mmf-iconbtn d-none d-sm-grid" aria-label={t('nav.help', 'Help')} title={t('nav.help', 'Help')}><i className="bi bi-question-circle" aria-hidden="true" /></Link>
            <Link to="/portal/notifications" className="mmf-iconbtn position-relative" aria-label={t('nav.notifications', 'Notifications')} title={t('nav.notifications', 'Notifications')}>
              <i className="bi bi-bell" aria-hidden="true" />
              {!!unread && <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill text-bg-danger">{unread}<span className="visually-hidden"> {t('nav.unread', 'unread')}</span></span>}
            </Link>
          </>
        )}
        {!(guestActions && !user) && <AvatarMenu />}
      </div>
    </header>
  );
}
