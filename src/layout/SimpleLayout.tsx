import { OfficialBanner, SiteFooter } from '@shared';
import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../app/hooks';
import { ImpersonationBanner, PreviewBanner } from '../components';
import { SkipLink } from './SkipLink';
import { TopBar } from './TopBar';

/** Pages without the side navigation: linking and the guardian's Family view. */
export function SimpleLayout({ width = 'wide' }: { width?: 'narrow' | 'wide' }) {
  const { t } = useTranslation();
  const { isPreview, isImpersonating } = useAuth();
  return (
    <div className="mmf-app mmf-app-simple">
      <SkipLink />
      <OfficialBanner t={t} />
      {isPreview && <PreviewBanner />}
      {isImpersonating && <ImpersonationBanner />}
      <TopBar student={false} />
      <main id="main" tabIndex={-1} className={`mmf-main mmf-simple ${width === 'narrow' ? 'mmf-narrow' : ''}`}>
        <div className="mmf-page"><Outlet /></div>
      </main>
      <SiteFooter t={t} />
    </div>
  );
}
