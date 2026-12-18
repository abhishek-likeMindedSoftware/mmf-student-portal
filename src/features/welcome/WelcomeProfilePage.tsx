import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useProfileQuery, useSetOnboardingStepMutation } from '../../api';
import { errorText, PageHeader, QueryBoundary } from '../../components';
import { ProfileFields, ProfileFormCards, useProfileForm } from '../profile';

export function WelcomeProfilePage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const q = useProfileQuery();
  const form = useProfileForm();
  const [setStep, stepping] = useSetOnboardingStepMutation();
  const [editing, setEditing] = useState<string | null>(null);
  const [unanswered, setUnanswered] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const busy = checking || stepping.isLoading;

  // Each card saves its own answers in its popup. Continue checks that every required question is answered; if one is not,
  // the step stays and the first card that needs answers opens with its errors shown.
  const next = async () => {
    setChecking(true);
    const cards = await form.findUnanswered();
    setChecking(false);
    if (cards === null) return;
    const first = form.sections.find(s => s.key === cards[0]);
    if (first) {
      setUnanswered(first.title || t('profile.moreAboutYou', 'More about you'));
      form.revealErrors();
      setEditing(first.key);
      return;
    }
    setUnanswered(null);
    const moved = await setStep(3).unwrap().then(() => true, () => false);
    if (moved) nav('/portal/welcome/priorities');
  };

  return (
    <>
      <PageHeader title={t('welcome.profileTitle', 'Check your details')} subtitle={t('welcome.profileHelp', 'This is what your school record says. If something is wrong, ask for a correction.')} />
      <QueryBoundary query={q} lines={6}>
        {p => (
          <>
            {/* DHE's own question cards fill the same grid as the record cards, so About you sits beside Contact. */}
            <ProfileFields profile={p} sections={['Identity', 'School', 'Contact']}>
              {form.hasQuestions && <ProfileFormCards state={form} editing={editing} onEditingChange={setEditing} inline />}
            </ProfileFields>
            <div aria-live="polite">
              {unanswered && form.needsAnswers.length > 0 && (
                <div className="alert alert-warning mt-3" role="alert">
                  {t('welcome.answerRequired', 'Answer the required questions in "{{section}}" to continue.', { section: unanswered })}
                </div>
              )}
              {form.checkFailed && <div className="alert alert-danger mt-3" role="alert">{t('welcome.checkFailed', 'We could not check your answers. Try again.')}</div>}
              {stepping.error && <div className="alert alert-danger mt-3" role="alert">{errorText(stepping.error, t)}</div>}
            </div>
            <div className="mt-4 d-flex justify-content-between">
              <button type="button" className="btn btn-outline-secondary" onClick={() => nav('/portal/welcome')}>{t('common.back', 'Back')}</button>
              <button type="button" className="btn btn-primary" disabled={busy || form.isLoading} onClick={() => void next()}>
                {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}{t('common.continue', 'Continue')}
              </button>
            </div>
          </>
        )}
      </QueryBoundary>
    </>
  );
}
