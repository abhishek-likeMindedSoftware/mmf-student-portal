import { DateText, EmptyState, Select, type ClaimChangeOptionsDto } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useActivityQuery, useChangeSelectionMutation, useCurrentClaimQuery, useLookupsQuery, useOffersQuery, useWithdrawClaimMutation } from '../../api';
import { ClaimTracker, ConfirmModal, errorText, PageHeader, QueryBoundary, SectionCard } from '../../components';
import { useAuth } from '../../app/hooks';
import { ContactDhe } from '../help/ContactDhe';
import { ActivityList } from './ActivityList';

const FILTERS = [{ key: '', label: 'All' }, { key: 'Claims', label: 'Claims' }, { key: 'Offers', label: 'Offers' }, { key: 'Profile', label: 'Profile' }];

/**
 * Withdraw or change a claim: both need a reason and a confirmation (plan 11). Only the actions DHE allows right now show
 * (Program Settings and the change deadline); when none is open the student sees how to contact DHE instead.
 */
function ClaimActions({ claimNumber, currentSlug, options }: { claimNumber: string; currentSlug: string; options: ClaimChangeOptionsDto }) {
  const { t } = useTranslation();
  if (!options.canWithdraw && !options.canChangeSelection) {
    const passed = options.unavailableReason === 'CLAIM_CHANGE_DEADLINE_PASSED';
    return (
      <ContactDhe
        title={passed ? t('activity.lockedTitle', 'Your claim can no longer be changed') : t('activity.dheTitle', 'Contact DHE to change your claim')}
        message={passed
          ? t('activity.lockedText', 'The deadline to change or withdraw your claim has passed. Contact DHE if something has changed.')
          : t('activity.dheText', 'Right now, DHE makes changes to a claim for you. Contact DHE if you want to withdraw or switch colleges.')}
      />
    );
  }
  return <ClaimActionButtons claimNumber={claimNumber} currentSlug={currentSlug} options={options} />;
}

function ClaimActionButtons({ claimNumber, currentSlug, options }: { claimNumber: string; currentSlug: string; options: ClaimChangeOptionsDto }) {
  const { t } = useTranslation();
  const reasons = useLookupsQuery().data?.withdrawReasons ?? [];
  const offers = useOffersQuery({}).data?.items.filter(o => o.slug !== currentSlug && o.status === 'Available' && o.offerType === 'DirectAdmission') ?? [];
  const [mode, setMode] = useState<'withdraw' | 'change' | null>(null);
  const [reason, setReason] = useState(''); const [newSlug, setNewSlug] = useState('');
  const [withdraw, w] = useWithdrawClaimMutation();
  const [change, c] = useChangeSelectionMutation();
  const { isImpersonating } = useAuth();
  const close = () => { setMode(null); setReason(''); setNewSlug(''); };
  const busy = w.isLoading || c.isLoading;
  const error = w.error ?? c.error;
  const confirm = async () => {
    // A refused call keeps the dialog open; its message shows from the mutation's error.
    const result = mode === 'withdraw' ? await withdraw({ claimNumber, reasonCode: reason }) : await change({ claimNumber, reasonCode: reason, newOfferSlug: newSlug });
    if (!('error' in result)) close();
  };
  const noOtherOffer = offers.length === 0;
  const describedBy = [isImpersonating && 'claim-actions-student-only', 'claim-actions-deadline'].filter(Boolean).join(' ');
  const withdrawBody = options.canClaimAgain
    ? t('activity.withdrawBody', 'The college will be told. You can still claim another spot before the deadline.')
    : options.canChangeSelection
      ? t('activity.withdrawBodyFinal', "The college will be told. After you withdraw, you will need DHE's help to claim a spot at another college. To switch colleges now, choose Change my selection instead.")
      : t('activity.withdrawBodyFinalNoChange', "The college will be told. After you withdraw, you will need DHE's help to claim a spot at another college.");
  return (
    <>
      <p id="claim-actions-deadline" className="small text-secondary mb-2">
        {t('activity.changeUntil', 'You can make changes until')} <strong><DateText value={options.changeDeadlineAt} /></strong>.
      </p>
      <div className="d-flex flex-wrap gap-2">
        {options.canChangeSelection && (
          <button type="button" className="btn btn-outline-primary" disabled={isImpersonating || noOtherOffer}
            aria-describedby={[describedBy, noOtherOffer && 'claim-actions-no-offer'].filter(Boolean).join(' ')}
            onClick={() => setMode('change')}>{t('activity.change', 'Change my selection')}</button>
        )}
        {options.canWithdraw && (
          <button type="button" className="btn btn-outline-danger" disabled={isImpersonating} aria-describedby={describedBy}
            onClick={() => setMode('withdraw')}>{t('activity.withdraw', 'Withdraw my claim')}</button>
        )}
      </div>
      {options.canChangeSelection && noOtherOffer && (
        <p id="claim-actions-no-offer" className="small text-secondary mt-2 mb-0">{t('activity.noOtherOffer', 'You have no other open offer to switch to.')}</p>
      )}
      {isImpersonating && <p id="claim-actions-student-only" className="small text-secondary mt-2 mb-0">{t('impersonation.studentOnly', 'Only the student can submit, withdraw or change a claim.')}</p>}
      <ConfirmModal open={mode !== null} danger={mode === 'withdraw'} busy={busy} confirmDisabled={!reason || (mode === 'change' && !newSlug)} onCancel={close} onConfirm={() => void confirm()}
        title={mode === 'withdraw' ? t('activity.withdrawTitle', 'Withdraw your claim?') : t('activity.changeTitle', 'Change your selection?')}
        confirmLabel={mode === 'withdraw' ? t('activity.withdraw', 'Withdraw my claim') : t('activity.changeConfirm', 'Change selection')}>
        {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
        <p>{mode === 'withdraw' ? withdrawBody : t('activity.changeBody', 'Your claim is withdrawn and the new college is told.')}</p>
        {mode === 'change' && (
          <div className="mb-3"><label className="form-label fw-semibold" htmlFor="new-offer">{t('activity.newOffer', 'New college')}</label>
            <Select id="new-offer" className="form-select" value={newSlug} onChange={e => setNewSlug(e.target.value)}><option value="">{t('common.choose', 'Choose…')}</option>{offers.map(o => <option key={o.slug} value={o.slug}>{o.institution.shortName}</option>)}</Select></div>
        )}
        <label className="form-label fw-semibold" htmlFor="reason">{t('activity.reason', 'Reason')}</label>
        <Select id="reason" className="form-select" value={reason} onChange={e => setReason(e.target.value)}><option value="">{t('common.choose', 'Choose…')}</option>{reasons.map(r => <option key={r.code} value={r.code}>{r.label}</option>)}</Select>
      </ConfirmModal>
    </>
  );
}

export function ActivityPage() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState('');
  const q = useActivityQuery({ filter: filter || undefined });
  const claim = useCurrentClaimQuery().data;
  const active = claim && (claim.status === 'Submitted' || claim.status === 'Delivered' || claim.status === 'Acknowledged') ? claim : null;
  return (
    <>
      <PageHeader title={t('nav.activity', 'Activity')} />
      <QueryBoundary query={q} lines={5}>
        {a => (
          <div className="d-grid gap-3">
            {a.tracker && <SectionCard accent title={t('claim.progress', 'Claim progress')} footer={active?.changeOptions ? <ClaimActions claimNumber={active.claimNumber} currentSlug={active.offer.slug} options={active.changeOptions} /> : undefined}><ClaimTracker tracker={a.tracker} /></SectionCard>}
            <SectionCard title={t('activity.timeline', 'Timeline')} headerActions={
              <div className="btn-group btn-group-sm" role="group" aria-label={t('activity.filter', 'Filter activity')}>
                {FILTERS.map(f => <button key={f.key} type="button" className={`btn ${filter === f.key ? 'btn-primary' : 'btn-outline-primary'}`} aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>{t(`activity.f.${f.label}`, f.label)}</button>)}
              </div>}>
              {a.items.length === 0 ? <EmptyState icon="clock-history" message={t('home.noActivity', 'Nothing yet.')} /> : <ActivityList events={a.items} />}
            </SectionCard>
          </div>
        )}
      </QueryBoundary>
    </>
  );
}
