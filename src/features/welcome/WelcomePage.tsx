import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useSetOnboardingStepMutation, useWelcomeQuery } from '../../api';
import { useAuth } from '../../app/hooks';
import { Markdown, QueryBoundary } from '../../components';

const NEXT: [string, string, string, string][] = [
  ['person-check', 'welcome.n1', 'Check your details', 'Make sure your name, school and contact details are right.'],
  ['sliders', 'welcome.n2', 'Tell us what matters', 'Pick what you care about most, such as cost or housing.'],
  ['mortarboard', 'welcome.n3', 'See your offers in order', 'Your offers are sorted to match, so the best fits come first.'],
];

export function WelcomePage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { user } = useAuth();
  const q = useWelcomeQuery();
  const [setStep] = useSetOnboardingStepMutation();
  const first = user?.displayName.split(/\s+/)[0] ?? '';
  return (
    <QueryBoundary query={q} lines={5}>
      {w => (
        <>
          <section className="mmf-hero mmf-welcome" aria-labelledby="welcome-h">
            <div className="main">
              <p className="eyebrow">{t('welcome.eyebrow', 'Your record is linked')}</p>
              <h1 id="welcome-h" className="h2 mb-2">{t('welcome.hello', 'Welcome, {{name}}', { name: first })}</h1>
              <div className="intro"><Markdown text={w.intro.bodyMarkdown} /></div>
              <div className="cta">
                <button type="button" className="btn btn-primary btn-lg" onClick={async () => { await setStep(2).unwrap(); nav('/portal/welcome/profile'); }}>
                  {t('welcome.start', 'Get started')} <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
                </button>
                <span className="time"><i className="bi bi-clock me-1" aria-hidden="true" />{t('welcome.time', 'About two minutes')}</span>
              </div>
            </div>
            <ul className="facts">
              <li><strong>{w.offerCount}</strong><span>{t('home.offers', 'Offers')}</span></li>
              <li><strong>{w.collegeCount}</strong><span>{t('home.colleges', 'Colleges')}</span></li>
              <li><strong>{w.daysLeft}</strong><span>{t('home.daysLeft', 'Days left to claim')}</span></li>
            </ul>
          </section>
          <h2 className="mmf-h-section">{t('welcome.next', 'What happens next')}</h2>
          <ol className="mmf-claimsteps three">
            {NEXT.map(([icon, key, title, text], n) => (
              <li key={key}><span className="n">{n + 1}</span><i className={`bi bi-${icon}`} aria-hidden="true" /><strong>{t(key, title)}</strong><span>{t(`${key}Text`, text)}</span></li>
            ))}
          </ol>
        </>
      )}
    </QueryBoundary>
  );
}
