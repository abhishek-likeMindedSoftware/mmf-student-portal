import { SignInShell } from '@shared';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** Every sign-in page: the navy brand panel with the same three promises, and the page's own form on the right. */
export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <SignInShell title={title} intro={subtitle} note={footer}
      headline={t('auth.headline', 'Your college offers, in one place.')}
      blurb={t('auth.blurb', 'See the Massachusetts public colleges that admitted you, compare what each may cost, and claim your spot.')}
      points={[
        t('auth.point1', 'No application to fill out: you already have offers'),
        t('auth.point2', 'Compare costs side by side with the cost planner'),
        t('auth.point3', 'Share your plan with a parent or guardian, on your terms'),
      ]}>
      {children}
    </SignInShell>
  );
}
