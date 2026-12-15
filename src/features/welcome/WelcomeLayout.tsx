import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSkipOnboardingMutation } from '../../api';
import { Stepper } from '../../components';

/** The three welcome steps share a stepper and a "Skip for now" link. */
export function WelcomeLayout() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [skip] = useSkipOnboardingMutation();
  const step = pathname.endsWith('/priorities') ? 3 : pathname.endsWith('/profile') ? 2 : 1;
  return (
    <div>
      <Stepper steps={[t('welcome.step1', 'Welcome'), t('welcome.step2', 'Your profile'), t('welcome.step3', 'Your priorities')]} current={step} />
      <Outlet />
      <p className="mt-4 text-center"><button type="button" className="btn btn-outline-secondary btn-sm" onClick={async () => { await skip().unwrap(); nav('/portal'); }}>{t('welcome.skip', 'Skip for now')}</button></p>
    </div>
  );
}
