import { LoadingPlaceholder } from '@shared';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import { useRedeemImpersonationMutation } from '../../api';
import { landingPathFor, useAuth } from '../../app/hooks';

const readCode = () => new URLSearchParams(window.location.hash.slice(1)).get('code');

/**
 * `/impersonate#code=` (MASTER_PLAN.md section 5.2): the console's "Impersonate" opens this page in a new tab. The
 * single-use code travels in the fragment, so no server or log sees it; it is taken out of the address bar and traded
 * for a student session that names the staff user, then the portal opens where the student would land.
 */
export function ImpersonationEntryPage() {
  const { t } = useTranslation();
  const { startSession } = useAuth();
  const [code] = useState(readCode);
  const [redeem] = useRedeemImpersonationMutation();
  const started = useRef(false);
  const [landing, setLanding] = useState<string | null>(null);
  const [failed, setFailed] = useState(!code);

  useEffect(() => {
    // The code works once, and Strict Mode runs effects twice in development.
    if (!code || started.current) return;
    started.current = true;
    window.history.replaceState(window.history.state, '', window.location.pathname);
    void redeem(code).unwrap()
      .then(res => setLanding(landingPathFor(startSession(res))))
      .catch(() => setFailed(true));
  }, [code, redeem, startSession]);

  if (landing) return <Navigate to={landing} replace />;
  if (failed) {
    return (
      <main id="main" className="container py-5" style={{ maxWidth: '40rem' }}>
        <h1 className="h4 mb-3">{t('impersonation.failedTitle', 'This sign-in link does not work')}</h1>
        <div className="alert alert-warning" role="alert">
          {t('impersonation.badLink', 'It has expired or was already used. Go back to the DHE Console and select Impersonate again.')}
        </div>
      </main>
    );
  }

  return (
    <main id="main" className="container py-5">
      <h1 className="visually-hidden">{t('impersonation.loading', 'Signing in as the student')}</h1>
      <p role="status" className="text-secondary">{t('impersonation.loading', 'Signing in as the student')}…</p>
      <LoadingPlaceholder lines={3} />
    </main>
  );
}
