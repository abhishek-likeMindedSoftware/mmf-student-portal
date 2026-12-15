import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useProfileQuery, useSetOnboardingStepMutation } from '../../api';
import { PageHeader, QueryBoundary } from '../../components';
import { ProfileFields } from '../profile';

export function WelcomeProfilePage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const q = useProfileQuery();
  const [setStep] = useSetOnboardingStepMutation();
  return (
    <>
      <PageHeader title={t('welcome.profileTitle', 'Check your details')} subtitle={t('welcome.profileHelp', 'This is what your school record says. If something is wrong, ask for a correction.')} />
      <QueryBoundary query={q} lines={6}>
        {p => (
          <>
            <ProfileFields profile={p} sections={['Identity', 'School', 'Contact']} />
            <div className="mt-4 d-flex justify-content-between">
              <button type="button" className="btn btn-outline-secondary" onClick={() => nav('/portal/welcome')}>{t('common.back', 'Back')}</button>
              <button type="button" className="btn btn-primary" onClick={async () => { await setStep(3).unwrap(); nav('/portal/welcome/priorities'); }}>{t('common.continue', 'Continue')}</button>
            </div>
          </>
        )}
      </QueryBoundary>
    </>
  );
}
