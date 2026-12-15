import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useCurrentClaimQuery, useReviewQuery, useSubmitClaimMutation } from '../../api';
import { EmptyState, LoadingPlaceholder } from '@shared';
import { errorText, PageHeader, QueryBoundary, SectionCard } from '../../components';
import { ConsentPanel } from './ConsentPanel';
import { STEP_TITLES } from './steps';

function Answers({ step, claim }: { step: number; claim: import('@shared').ClaimDto }) {
  const { t } = useTranslation();
  const program = claim.programUndecided ? t('claim.undecided', 'I am not sure yet') : claim.programs.find(p => p.code === claim.programCode)?.name ?? '—';
  const rows: Record<number, [string, string][]> = {
    1: [[t('claim.s1Confirm', 'My profile is correct'), claim.profileConfirmed ? t('common.yes', 'Yes') : t('common.no', 'No')]],
    2: [[t('claim.program', 'Program'), program]],
    3: [[t('claim.term', 'Start term'), claim.term.name], [t('prefs.housing', 'Housing'), claim.housingInterest ? t(`housing.${claim.housingInterest}`, claim.housingInterest) : '—'], ...(claim.housingInterest === 'OnCampus' ? [[t('claim.accommodation', 'I may need a housing accommodation'), claim.accommodationFlag ? t('common.yes', 'Yes') : t('common.no', 'No')], [t('claim.llc', 'Send me information about living-learning communities'), claim.llcInterest ? t('common.yes', 'Yes') : t('common.no', 'No')]] as [string, string][] : [])],
    4: [[t('auth.email', 'Email address'), claim.contact.email ?? '—'], [t('profile.mobile', 'Mobile phone'), claim.contact.mobilePhone ?? '—'], [t('claim.smsOpt', 'The college may text me'), claim.contact.smsOptIn ? t('common.yes', 'Yes') : t('common.no', 'No')]],
    5: [[t('claim.acks', 'Please read and agree'), `${[...claim.acknowledgments, ...claim.consents].filter(i => i.accepted).length} / ${claim.acknowledgments.length + claim.consents.length}`], [t('claim.typedName', 'Type your full legal name'), claim.typedName ?? '—']],
  };
  return <dl className="row mb-0">{(rows[step] ?? []).map(([k, v]) => <div key={k} className="col-sm-6 mb-2"><dt className="small text-secondary fw-normal">{k}</dt><dd className="mb-0 fw-semibold">{v}</dd></div>)}</dl>;
}

/** Every answer grouped by step with Edit links, the blockers, and Submit (plan 11). */
export function ReviewPage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const draft = useCurrentClaimQuery();
  const claimNumber = draft.data?.claimNumber ?? '';
  const review = useReviewQuery(claimNumber, { skip: !claimNumber });
  const [submit, { isLoading, error }] = useSubmitClaimMutation();

  if (draft.isLoading) return <LoadingPlaceholder lines={5} />;
  if (!draft.data) return <EmptyState icon="flag" message={t('claim.none', 'Pick an offer first, then choose Claim my spot.')} action={<Link to="/portal/offers" className="btn btn-primary">{t('nav.offers', 'My Offers')}</Link>} />;

  return (
    <>
      <PageHeader title={t('claim.reviewTitle', 'Review your claim')} breadcrumbs={[{ label: t('nav.claim', 'Claim My Spot'), to: '/portal/claim' }, { label: t('claim.step6', STEP_TITLES[5]) }]} />
      <QueryBoundary query={review} lines={6}>
        {r => (
          <>
            <div className="d-grid gap-3 mb-4">
              {r.steps.filter(s => s.step <= 5).map(s => (
                <SectionCard key={s.step} title={`${s.step}. ${t(`claim.step${s.step}`, s.title)}`}
                  headerActions={<><span className={`badge ${s.valid ? 'text-bg-success' : 'text-bg-warning'} me-2`}><i className={`bi ${s.valid ? 'bi-check-lg' : 'bi-exclamation-triangle'} me-1`} aria-hidden="true" />{s.valid ? t('claim.complete', 'Complete') : t('claim.incomplete', 'Needs attention')}</span><Link to="/portal/claim" state={{ step: s.step }} className="btn btn-sm btn-outline-primary">{t('common.edit', 'Edit')}</Link></>}>
                  <Answers step={s.step} claim={r.claim} />
                  {s.message && <div className="text-danger small mt-2">{s.message}</div>}
                </SectionCard>
              ))}
            </div>
            <ConsentPanel claim={r.claim} />
            {r.blockers.some(b => b.code !== 'CLAIM_GUARDIAN_CONSENT_REQUIRED') && (
              <div className="alert alert-warning" role="alert">
                <ul className="mb-0">{r.blockers.filter(b => b.code !== 'CLAIM_GUARDIAN_CONSENT_REQUIRED').map(b => <li key={b.code}>{b.message}</li>)}</ul>
              </div>
            )}
            {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
            <button type="button" className="btn btn-primary btn-lg" disabled={r.blockers.length > 0 || isLoading}
              onClick={async () => { const c = await submit(claimNumber).unwrap(); nav(`/portal/claim/${c.claimNumber}/confirmation`, { replace: true }); }}>
              {t('claim.submit', 'Submit my claim')}
            </button>
          </>
        )}
      </QueryBoundary>
    </>
  );
}
