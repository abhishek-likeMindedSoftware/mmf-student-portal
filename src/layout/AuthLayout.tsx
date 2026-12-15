import { Outlet } from 'react-router-dom';
import { OfficialBanner } from '@shared';
import { useTranslation } from 'react-i18next';
import { DevPanelSlot } from './DevPanelSlot';
import { SkipLink } from './SkipLink';

/** Sign-in pages: the banner, then the full-height brand panel and form (see SignInShell). */
export function AuthLayout() {
  const { t } = useTranslation();
  return (
    <>
      <SkipLink />
      <OfficialBanner t={t} />
      <main id="main" tabIndex={-1}><Outlet /></main>
      <DevPanelSlot placement="corner" />
    </>
  );
}
