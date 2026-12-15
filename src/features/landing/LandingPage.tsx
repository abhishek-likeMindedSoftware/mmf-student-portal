import { DateText, LoadingPlaceholder, OfficialBanner, SiteFooter } from '@shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useLandingQuery } from '../../api';
import { CampusMosaic } from './CampusMosaic';
import { useDisplay } from '../../app/useDisplay';
import { landingPathFor, useAuth } from '../../app/hooks';
import { ErrorState, FaqAccordion } from '../../components';
import { SkipLink } from '../../layout/SkipLink';
import { TopBar } from '../../layout/TopBar';

const SEGMENT_LABEL: Record<string, { label: string; icon: string }> = {
  CommunityCollege: { label: 'Community colleges', icon: 'building' },
  StateUniversity: { label: 'State universities', icon: 'bank' },
  UMass: { label: 'University of Massachusetts', icon: 'mortarboard' },
};

const STEPS = [
  { icon: 'link-45deg', title: 'Find your record', text: 'Tell us who you are and answer a few questions about your school record.' },
  { icon: 'mortarboard', title: 'See your offers', text: 'Review the colleges that admitted you, with what each may cost.' },
  { icon: 'calculator', title: 'Plan the cost', text: 'Compare offers side by side and see what is left after grants.' },
  { icon: 'flag', title: 'Claim your spot', text: 'Choose your college, confirm your details and send your claim in minutes.' },
];

const FEATURES = [
  { icon: 'columns-gap', title: 'Compare side by side', text: 'Put up to three offers next to each other: tuition, fees, housing, grants and your estimated net cost.' },
  { icon: 'calculator', title: 'Cost planner', text: 'Add what you can contribute and see how much is left to cover for each college.' },
  { icon: 'geo-alt', title: 'Explore on the map', text: 'Find every public campus in Massachusetts and filter by type, region and subject.' },
  { icon: 'people', title: 'Bring your family in', text: 'Invite a parent or guardian to follow along and give consent when you are under 18.' },
  { icon: 'translate', title: 'Your language', text: 'Use the portal in the language you are most comfortable with, with text size and contrast settings.' },
  { icon: 'shield-lock', title: 'Private and secure', text: 'Your school record stays protected. You choose what family members can see.' },
];

const daysUntil = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5));

/** The public front door. Works signed out at 360px; the one primary action is signing in or creating an account. */
export function LandingPage() {
  const { t } = useTranslation();
  const { language } = useDisplay();
  const { user } = useAuth();
  const landing = useLandingQuery(language);
  const colleges = landing.data?.segments.reduce((n, s) => n + s.institutions.length, 0) ?? 0;
  const cta = <Link to={user ? landingPathFor(user) : '/login'} className="btn btn-primary btn-lg">{user ? t('landing.continue', 'Go to my portal') : t('landing.cta', 'Sign in or create an account')} <i className="bi bi-arrow-right ms-1" aria-hidden="true" /></Link>;
  return (
    <div className="mmf-app">
      <SkipLink />
      <OfficialBanner t={t} />
      <TopBar student={false} guestActions />
      <main id="main" tabIndex={-1}>
        <section className="mmf-hero mmf-land-hero" aria-labelledby="land-title">
          {landing.data ? <CampusMosaic segments={landing.data.segments} /> : <div className="mmf-show placeholder" aria-hidden="true" />}
          <div className="mmf-wrap">
            <div className="row align-items-center g-5">
              <div className="col-lg-6">
                <h1 id="land-title">{t('landing.title', 'Massachusetts Direct Admissions.')}</h1>
                <p className="lead">{t('landing.lead', 'A Department of Higher Education service for Massachusetts high school seniors pre-admitted to public colleges and universities.')}</p>
                <div className="d-flex flex-wrap gap-2 mt-4">
                  {cta}
                  <a href="#how" className="btn btn-ghost btn-lg">{t('landing.how', 'How it works')}</a>
                </div>
                {landing.data && (
                  <div className="mmf-land-deadline mt-4">
                    <i className="bi bi-calendar-check" aria-hidden="true" />
                    <div>
                      <small>{t('landing.deadline', 'Claim your spot by')}</small>
                      <strong><DateText value={landing.data.term.claimDeadlineAt} format="date" /></strong>
                    </div>
                    <span className="days">{daysUntil(landing.data.term.claimDeadlineAt)}<small>{t('landing.daysLeft', 'days left')}</small></span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="mmf-wrap">
          <dl className="mmf-land-stats">
            <div><dt>{t('landing.statColleges', 'Public colleges')}</dt><dd>{colleges || '—'}</dd></div>
            <div><dt>{t('landing.statTypes', 'College types')}</dt><dd>{landing.data?.segments.length ?? '—'}</dd></div>
            <div><dt>{t('landing.statSteps', 'Steps to claim')}</dt><dd>6</dd></div>
            <div><dt>{t('landing.statCost', 'Cost to claim')}</dt><dd>$0</dd></div>
          </dl>
        </div>

        <section className="mmf-section" id="how" aria-labelledby="how-title">
          <div className="mmf-wrap">
            <p className="mmf-kicker">{t('landing.howKicker', 'Four simple steps')}</p>
            <h2 className="title" id="how-title">{t('landing.howTitle', 'How it works')}</h2>
            <ol className="mmf-land-steps">
              {STEPS.map((x, i) => (
                <li key={x.title}>
                  <span className="n">{i + 1}</span>
                  <div className="ico"><i className={`bi bi-${x.icon}`} aria-hidden="true" /></div>
                  <h3>{t(`landing.step${i + 1}`, x.title)}</h3>
                  <p>{t(`landing.step${i + 1}Text`, x.text)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mmf-section alt" aria-labelledby="feat-title">
          <div className="mmf-wrap">
            <p className="mmf-kicker">{t('landing.featKicker', 'Inside your portal')}</p>
            <h2 className="title" id="feat-title">{t('landing.featTitle', 'Everything you need to decide')}</h2>
            <div className="row g-3">
              {FEATURES.map((f, i) => (
                <div className="col-md-6 col-lg-4" key={f.title}>
                  <div className="mmf-feature"><div className="ico"><i className={`bi bi-${f.icon}`} aria-hidden="true" /></div><div><h3>{t(`landing.feat${i + 1}`, f.title)}</h3><p>{t(`landing.feat${i + 1}Text`, f.text)}</p></div></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mmf-section" aria-labelledby="col-title">
          <div className="mmf-wrap">
            <p className="mmf-kicker">{t('landing.colKicker', 'Who admitted you')}</p>
            <h2 className="title" id="col-title">{t('landing.colleges', 'Participating colleges')}</h2>
            {landing.isLoading && <LoadingPlaceholder lines={4} />}
            {landing.isError && <ErrorState error={landing.error} onRetry={() => void landing.refetch()} />}
            <div className="row g-3">
              {landing.data?.segments.map(s => (
                <div className="col-lg-4" key={s.segment}>
                  <div className="mmf-segment">
                    <div className="seg-head"><span className="seg-ico"><i className={`bi bi-${SEGMENT_LABEL[s.segment]?.icon ?? 'building'}`} aria-hidden="true" /></span><div><h3>{t(`segment.${s.segment}`, SEGMENT_LABEL[s.segment]?.label ?? s.segment)}</h3><small>{t('landing.count', '{{count}} colleges', { count: s.institutions.length })}</small></div></div>
                    <ul>{s.institutions.map(i => <li key={i.slug}><span>{i.shortName}</span><small>{i.city}</small></li>)}</ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mmf-section alt" aria-labelledby="fam-title">
          <div className="mmf-wrap">
            <div className="mmf-land-family">
              <div className="ico"><i className="bi bi-people-fill" aria-hidden="true" /></div>
              <div className="flex-grow-1">
                <h2 id="fam-title">{t('landing.famTitle', 'Are you a parent or guardian?')}</h2>
                <p>{t('landing.famText', 'Your student can invite you to follow their offers and give consent for their claim. Open the invitation link you received by email, or sign in to accept it.')}</p>
              </div>
              <Link to="/login" className="btn btn-outline-primary">{t('landing.famCta', 'Sign in to accept')}</Link>
            </div>
          </div>
        </section>

        {landing.data && (
          <section className="mmf-section" aria-labelledby="faq-title">
            <div className="mmf-wrap" style={{ maxWidth: 880 }}>
              <p className="mmf-kicker">{t('landing.faqKicker', 'Good to know')}</p>
              <h2 className="title" id="faq-title">{landing.data.faq.title ?? t('landing.faq', 'Common questions')}</h2>
              <FaqAccordion text={landing.data.faq.bodyMarkdown} />
            </div>
          </section>
        )}

        <section className="mmf-land-cta" aria-labelledby="cta-title">
          <div className="mmf-wrap">
            <h2 id="cta-title">{t('landing.ctaTitle', 'Ready to see your offers?')}</h2>
            <p>{t('landing.ctaText', 'Sign in with MyMassGov, then find your school record to see your offers.')}</p>
            {cta}
          </div>
        </section>
      </main>
      <SiteFooter t={t} />
    </div>
  );
}
