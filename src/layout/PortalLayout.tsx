import { OfficialBanner, SiteFooter } from '@shared';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../app/hooks';
import { ImpersonationBanner, PreviewBanner } from '../components';
import { AssistantWidget } from '../features/assistant/AssistantWidget';
import { BottomTabBar } from './BottomTabBar';
import { NavMenu } from './NavMenu';
import { SkipLink } from './SkipLink';
import { TopBar } from './TopBar';

/** Banner, header, side navigation (tab bar on phones), the page, then the footer. The skip link comes first (plan 5.2). */
export function PortalLayout() {
  const { t } = useTranslation();
  const [navOpen, setNavOpen] = useState(true);
  const { isPreview, isImpersonating } = useAuth();
  const main = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  // On every route change, move focus to the page so keyboard and screen reader users start at the top.
  useEffect(() => { window.scrollTo(0, 0); main.current?.focus({ preventScroll: true }); }, [pathname]);

  return (
    <div className="mmf-app">
      <SkipLink />
      <OfficialBanner t={t} />
      {isPreview && <PreviewBanner />}
      {isImpersonating && <ImpersonationBanner />}
      <TopBar student navOpen={navOpen} onToggleNav={() => setNavOpen(o => !o)} />
      <div className="mmf-body">
        <NavMenu open={navOpen} />
        <div className="mmf-col">
          <main id="main" ref={main} tabIndex={-1} className="mmf-main">
            <div className="mmf-page"><Outlet /></div>
          </main>
          <SiteFooter t={t} />
        </div>
      </div>
      <BottomTabBar />
      <AssistantWidget />
    </div>
  );
}
