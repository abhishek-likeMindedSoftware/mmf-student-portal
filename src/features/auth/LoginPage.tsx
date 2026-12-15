import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthCard } from './AuthCard';
import { PersonaPicker } from './PersonaPicker';

const DEMO = import.meta.env.VITE_DEMO === 'true';
const API = import.meta.env.VITE_API_BASE_URL ?? '/api';

/**
 * The only way in: Sign in with MyMassGov (OpenID Connect, requirements area D). The portal holds no password; accounts are made on MyMassGov.
 * In the demo, MyMassGov is simulated by a list of people to sign in as.
 */
export function LoginPage() {
  const { t } = useTranslation();
  const [picking, setPicking] = useState(false);
  const start = () => { if (DEMO) setPicking(true); else window.location.assign(`${API}/auth/mymassgov/login`); };
  return (
    <AuthCard title={t('auth.signIn', 'Sign in')} subtitle={t('auth.signInHint', 'Use your MyMassGov account. We never see or store your password.')}
        footer={<>{t('auth.noAccount', 'No MyMassGov account yet?')} <a href="https://www.mass.gov/info-details/mymassgov" target="_blank" rel="noreferrer">{t('auth.createOnMmg', 'Create one on MyMassGov')}<span className="visually-hidden"> {t('common.newTab', '(opens in a new tab)')}</span></a></>}>
      <button type="button" className="btn btn-mmg btn-lg w-100" onClick={start} aria-expanded={DEMO ? picking : undefined}>
        <i className="bi bi-shield-lock me-2" aria-hidden="true" />{t('auth.withMmg', 'Sign in with MyMassGov')}
      </button>
      <p className="small text-secondary mt-3 mb-0">{t('auth.afterSignIn', 'First time here? After you sign in you will find your school record and answer three questions to confirm it is you.')}</p>
      {DEMO && picking && <PersonaPicker />}
    </AuthCard>
  );
}
