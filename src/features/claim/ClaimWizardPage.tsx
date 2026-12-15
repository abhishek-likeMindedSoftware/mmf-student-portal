import { StatusBadge } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { ClaimDto } from '@shared';
import { useCurrentClaimQuery, useSaveStepMutation } from '../../api';
import { errorText, PageHeader, QueryBoundary, SavedIndicator, SectionCard, Stepper } from '../../components';
import { useAutosave } from '../../hooks/useAutosave';
import { ClaimOverview } from './ClaimOverview';
import { CollegeStrip } from './CollegeStrip';
import { Step1Profile, Step2Program, Step3Housing, Step4Contact, Step5Consent } from './StepPanels';
import { bodyFor, draftFrom, STEP_TITLES, stepIsValid, type ClaimDraft } from './steps';

const PANELS = [Step1Profile, Step2Program, Step3Housing, Step4Contact, Step5Consent];

function Wizard({ claim }: { claim: ClaimDto }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  // The review page's Edit links open the wizard on that step.
  const requested = (useLocation().state as { step?: number } | null)?.step;
  const [step, setStep] = useState(Math.min(Math.max(requested ?? claim.currentStep, 1), 5));
  const [draft, setDraft] = useState<ClaimDraft>(() => draftFrom(claim));
  const [savedAt, setSavedAt] = useState<string | null>(claim.lastSavedAt);
  const [save, { isLoading, error }] = useSaveStepMutation();

  const valid = stepIsValid(step, draft, claim);
  const persist = async (s: number, d: ClaimDraft) => {
    const req = bodyFor(s, d);
    if (!req || !stepIsValid(s, d, claim)) return true;
    const res = await save({ claimNumber: claim.claimNumber, ...req }).unwrap().catch(() => null);
    if (res) setSavedAt(res.lastSavedAt);
    return !!res;
  };
  // Every change saves itself after 800 ms, but only when the step is complete enough for the API to accept.
  useAutosave(draft, d => void persist(step, d));

  const go = async (to: number) => { if (!(await persist(step, draft))) return; if (to > 5) nav('/portal/claim/review'); else setStep(to); };
  const Panel = PANELS[step - 1];

  return (
    <>
      <PageHeader title={t('claim.title', 'Claim your spot at {{college}}', { college: claim.offer.institution.shortName })} subtitle={t('claim.saves', 'Your answers save as you go.')} />
      <CollegeStrip institution={claim.offer.institution} program={claim.offer.programName} />
      <Stepper steps={STEP_TITLES.map((s, i) => t(`claim.step${i + 1}`, s))} current={step} onSelect={n => setStep(n)} />
      <SectionCard accent title={t(`claim.step${step}`, STEP_TITLES[step - 1])} footer={<div className="d-flex justify-content-between align-items-center"><SavedIndicator lastSavedAt={savedAt} saving={isLoading} /></div>}>
        {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
        <Panel claim={claim} draft={draft} onChange={p => setDraft(d => ({ ...d, ...p }))} />
      </SectionCard>
      <div className="mmf-sticky-bottom p-3 mt-3 d-flex justify-content-between">
        <button type="button" className="btn btn-outline-secondary" disabled={step === 1} onClick={() => void go(step - 1)}>{t('common.back', 'Back')}</button>
        <button type="button" className="btn btn-primary" disabled={!valid || isLoading} onClick={() => void go(step + 1)}>{step === 5 ? t('claim.toReview', 'Review my claim') : t('common.continue', 'Continue')}</button>
      </div>
    </>
  );
}

export function ClaimWizardPage() {
  const { t } = useTranslation();
  const q = useCurrentClaimQuery();
  return (
    <QueryBoundary query={q} lines={6}>
      {claim => !claim ? <ClaimOverview /> : claim.status !== 'Draft' ? (
        <>
          <PageHeader title={t('nav.claim', 'Claim My Spot')} subtitle={t('claim.doneSub', 'Your claim has been sent.')} />
          <SectionCard accent icon="flag" title={claim.offer.institution.name}>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <div className="small text-secondary">{t('claim.number', 'Claim number')}</div>
                <div className="fs-5 fw-bold">{claim.claimNumber}</div>
                <div className="mt-1"><StatusBadge status={claim.status} /></div>
              </div>
              <div className="d-flex flex-wrap gap-2">
                <Link to={`/portal/claim/${claim.claimNumber}/confirmation`} className="btn btn-primary">{t('claim.seeClaim', 'See your claim')}</Link>
                <Link to="/portal/activity" className="btn btn-outline-primary">{t('claim.changeOrWithdraw', 'Change or withdraw')}</Link>
              </div>
            </div>
          </SectionCard>
        </>
      ) : <Wizard key={claim.claimNumber} claim={claim} />}
    </QueryBoundary>
  );
}
