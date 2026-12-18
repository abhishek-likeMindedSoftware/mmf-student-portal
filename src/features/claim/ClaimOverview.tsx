import { CollegeBanner, DateText, MoneyText, StatusBadge, type OfferCardDto } from '@shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useHomeQuery, useOfferQuery, useOffersQuery } from '../../api';
import { ContactDhe } from '../help/ContactDhe';
import { useAuth } from '../../app/hooks';
import { CountdownBadge, PageHeader, QueryBoundary, SectionCard } from '../../components';
import { crestClass, initials } from '../offers/initials';
import { ClaimButton } from './ClaimButton';
import { STEP_TITLES } from './steps';

const STEP_ICONS = ['person-check', 'journal-bookmark', 'house-door', 'envelope-at', 'shield-check', 'send-check'];
const STEP_HELP = [
  'Check your name, school and date of birth.',
  'Pick a program, or choose "not sure yet".',
  'Tell the college if you want housing.',
  'Confirm how the college can reach you.',
  'Read and agree to a few short statements.',
  'Look everything over, then send your claim.',
];

function CollegeRow({ offer }: { offer: OfferCardDto }) {
  const { t } = useTranslation();
  const detail = useOfferQuery(offer.slug).data;
  const i = offer.institution;
  return (
    <li className="mmf-claimrow">
      <div className="thumb"><CollegeBanner slug={i.slug} segment={i.segment} imageUrl={i.imageUrl} height={64} /><span className={`mmf-crest ${crestClass(i.segment)}`} aria-hidden="true">{initials(i.shortName)}</span></div>
      <div className="who">
        <Link to={`/portal/offers/${offer.slug}`} className="nm">{i.name}</Link>
        <span className="sub">{offer.programName ?? i.city} · <StatusBadge status={offer.status} /></span>
      </div>
      <div className="cost"><span className="lbl">{t('offers.netCost', 'Estimated net cost per year')}</span><strong><MoneyText amount={offer.estimatedNetCost} /></strong></div>
      <div className="act">{detail ? <ClaimButton offer={detail} compact /> : <span className="spinner-border spinner-border-sm text-secondary" aria-label={t('common.loading', 'Loading')} />}</div>
    </li>
  );
}

/** What "Claim My Spot" shows when there is no claim in progress: the steps, what to have ready, and a button for each college. */
export function ClaimOverview() {
  const { t } = useTranslation();
  const q = useOffersQuery({});
  const home = useHomeQuery().data;
  const { user } = useAuth();
  const under18 = user?.student?.isUnder18;
  // The page says once why claiming is not possible; each college row then only names the reason.
  const blocked = !home ? null
    : !home.claimWindowOpen ? { title: t('claim.closedTitle', 'Claiming is not open'), text: t('claim.closedText', 'The claim window is not open right now. Contact DHE if you need help with your spot.') }
      : !home.canClaimAgain ? { title: t('claim.againTitle', 'Contact DHE to claim again'), text: t('claim.againText', 'You withdrew your claim, so DHE needs to help you claim a spot at another college.') }
        : null;
  return (
    <>
      <PageHeader title={t('nav.claim', 'Claim My Spot')} subtitle={t('claim.overviewSub', 'Tell one college you are coming. You can change your mind before the deadline.')} />
      <QueryBoundary query={q} lines={6}>
        {data => (
          <>
            {blocked ? <ContactDhe className="mb-4" title={blocked.title} message={blocked.text} /> : (
            <section className="mmf-hero mb-4" aria-labelledby="claim-hero">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                <div>
                  <p className="eyebrow">{t('claim.eyebrow', 'Fall 2027')}</p>
                  <h2 id="claim-hero" className="h2 mb-2">{t('claim.heroTitle', 'Ready to claim your spot?')}</h2>
                  <p className="mb-0">{t('claim.heroText', 'It takes about ten minutes and saves as you go. Choose a college below to begin.')}</p>
                </div>
                <div className="mmf-hero-glass text-center">
                  <div className="small text-uppercase fw-semibold" style={{ letterSpacing: '.08em', color: '#c3d9ec' }}>{t('landing.deadline', 'Claim your spot by')}</div>
                  <div className="fs-4 fw-bold text-white"><DateText value={data.term.claimDeadlineAt} format="date" /></div>
                  <CountdownBadge deadline={data.term.claimDeadlineAt} />
                </div>
              </div>
            </section>
            )}

            <h2 className="mmf-h-section">{t('claim.howTitle', 'What you will do')}</h2>
            <ol className="mmf-claimsteps">
              {STEP_TITLES.map((s, n) => (
                <li key={s}><span className="n">{n + 1}</span><i className={`bi bi-${STEP_ICONS[n]}`} aria-hidden="true" /><strong>{t(`claim.step${n + 1}`, s)}</strong><span>{t(`claim.stepHelp${n + 1}`, STEP_HELP[n])}</span></li>
              ))}
            </ol>

            <div className="row g-3">
              <div className="col-lg-8">
                <h2 className="mmf-h-section">{t('claim.pick', 'Choose your college')}</h2>
                <ul className="mmf-claimlist">{data.items.map(o => <CollegeRow key={o.slug} offer={o} />)}</ul>
              </div>
              <div className="col-lg-4 d-grid gap-3 align-content-start">
                <h2 className="mmf-h-section mb-0">{t('claim.ready', 'Before you start')}</h2>
                <SectionCard>
                  <ul className="mmf-checks">
                    <li><i className="bi bi-check-circle" aria-hidden="true" />{t('claim.r1', 'Your email address and, if you like, a mobile number')}</li>
                    <li><i className="bi bi-check-circle" aria-hidden="true" />{t('claim.r2', 'The program you are interested in (or "not sure yet")')}</li>
                    <li><i className="bi bi-check-circle" aria-hidden="true" />{t('claim.r3', 'About ten minutes. Your answers save as you type')}</li>
                    {under18 && <li className="warn"><i className="bi bi-people" aria-hidden="true" /><span>{t('claim.r4', 'You are under 18, so a parent or guardian must give consent.')} <Link to="/portal/family">{t('claim.r4Link', 'Invite them in Family Access')}</Link></span></li>}
                  </ul>
                </SectionCard>
                <SectionCard title={t('claim.mind', 'Changed your mind?')}>
                  <p className="small text-secondary mb-0">{t('claim.mindText', 'You can switch to a different college from Activity until the change deadline. Claiming is free and is not an application.')}</p>
                </SectionCard>
              </div>
            </div>
          </>
        )}
      </QueryBoundary>
    </>
  );
}
