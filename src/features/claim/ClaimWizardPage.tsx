import { isApiError, StatusBadge } from '@shared';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { ClaimDto } from '@shared';
import { useCurrentClaimQuery, useSaveClaimFormMutation, useSaveStepMutation } from '../../api';
import { errorText, PageHeader, QueryBoundary, SavedIndicator, SectionCard, Stepper } from '../../components';
import { useAutosave } from '../../hooks/useAutosave';
import { ClaimOverview } from './ClaimOverview';
import { CollegeStep } from './CollegeStep';
import { CollegeStrip } from './CollegeStrip';
import { Step1Profile, Step2Program, Step3Housing, Step4Contact, Step5Consent } from './StepPanels';
import { bodyFor, draftFrom, stepIsValid, stepKeysFor, STEP_TITLES, titleIndex, type ClaimDraft } from './steps';
import type { ClaimStepKey } from '@shared';

const PANELS = { profile: Step1Profile, program: Step2Program, housing: Step3Housing, contact: Step4Contact, agreements: Step5Consent };

function Wizard({ claim }: { claim: ClaimDto }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const keys = stepKeysFor(claim);
  const titleOf = (key: ClaimStepKey) => key === 'college'
    ? t('claim.stepCollege', 'Questions from {{college}}', { college: claim.collegeShortName })
    : t(`claim.step${titleIndex(key)}`, STEP_TITLES[titleIndex(key) - 1]);
  // The review page's Edit links open the wizard on that step.
  const requested = (useLocation().state as { step?: number } | null)?.step;
  const [step, setStep] = useState(Math.min(Math.max(requested ?? claim.currentStep, 1), keys.length));
  const [draft, setDraft] = useState<ClaimDraft>(() => draftFrom(claim));
  const [savedAt, setSavedAt] = useState<string | null>(claim.lastSavedAt);
  const [showErrors, setShowErrors] = useState(false);
  const [save, { isLoading: savingStep, error: stepError }] = useSaveStepMutation();
  const [saveForm, { isLoading: savingForm, error: formError }] = useSaveClaimFormMutation();
  const isLoading = savingStep || savingForm;
  const error = stepError ?? formError;
  const patch = useCallback((p: Partial<ClaimDraft>) => setDraft(d => ({ ...d, ...p })), []);

  const key = keys[step - 1];
  const valid = stepIsValid(key, draft, claim);
  const persist = async (k: ClaimStepKey, d: ClaimDraft) => {
    if (!stepIsValid(k, d, claim)) return true;
    if (k === 'college') {
      const res = await saveForm({ claimNumber: claim.claimNumber, values: d.college }).unwrap().catch(() => null);
      if (res) setSavedAt(new Date().toISOString());
      return !!res;
    }
    const req = bodyFor(k, d);
    if (!req) return true;
    const res = await save({ claimNumber: claim.claimNumber, ...req }).unwrap().catch(() => null);
    if (res) setSavedAt(res.lastSavedAt);
    return !!res;
  };
  // Every change saves itself after 800 ms, but only when the step is complete enough for the API to accept.
  useAutosave(draft, d => void persist(key, d));

  const go = async (to: number) => {
    if (to > step && !valid) { setShowErrors(true); return; }
    if (!(await persist(key, draft))) return;
    setShowErrors(false);
    if (to > keys.length) nav('/portal/claim/review'); else setStep(to);
  };
  const Panel = key === 'college' ? null : PANELS[key];

  return (
    <>
      <PageHeader title={t('claim.title', 'Claim your spot at {{college}}', { college: claim.offer.institution.shortName })} subtitle={t('claim.saves', 'Your answers save as you go.')} />
      <CollegeStrip institution={claim.offer.institution} program={claim.offer.programName} />
      <Stepper steps={keys.map(titleOf)} current={step} onSelect={n => setStep(n)} />
      <SectionCard accent title={titleOf(key)} footer={<div className="d-flex justify-content-between align-items-center"><SavedIndicator lastSavedAt={savedAt} saving={isLoading} /></div>}>
        {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
        {Panel ? <Panel claim={claim} draft={draft} onChange={patch} fieldErrors={isApiError(error) ? error.errors : undefined} /> : <CollegeStep claim={claim} draft={draft} onChange={patch} showErrors={showErrors} />}
      </SectionCard>
      <div className="mmf-sticky-bottom p-3 mt-3 d-flex justify-content-between">
        <button type="button" className="btn btn-outline-secondary" disabled={step === 1} onClick={() => void go(step - 1)}>{t('common.back', 'Back')}</button>
        <button type="button" className="btn btn-primary" disabled={isLoading || (!valid && key !== 'college')} aria-disabled={!valid} onClick={() => void go(step + 1)}>{step === keys.length ? t('claim.toReview', 'Review my claim') : t('common.continue', 'Continue')}</button>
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
