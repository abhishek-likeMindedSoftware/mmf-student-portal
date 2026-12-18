import { EmptyState, Select } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useActivityQuery, useChangeSelectionMutation, useCurrentClaimQuery, useLookupsQuery, useOffersQuery, useWithdrawClaimMutation } from '../../api';
import { ClaimTracker, ConfirmModal, errorText, PageHeader, QueryBoundary, SectionCard } from '../../components';
import { useAuth } from '../../app/hooks';
import { ActivityList } from './ActivityList';

const FILTERS = [{ key: '', label: 'All' }, { key: 'Claims', label: 'Claims' }, { key: 'Offers', label: 'Offers' }, { key: 'Profile', label: 'Profile' }];

/** Withdraw or change a claim: both need a reason and a confirmation (plan 11). */
function ClaimActions({ claimNumber, currentSlug }: { claimNumber: string; currentSlug: string }) {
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
    if (mode === 'withdraw') await withdraw({ claimNumber, reasonCode: reason }).unwrap(); else await change({ claimNumber, reasonCode: reason, newOfferSlug: newSlug }).unwrap();
    close();
  };
  return (
    <>
      <div className="d-flex flex-wrap gap-2">
        <button type="button" className="btn btn-outline-primary" disabled={isImpersonating} aria-describedby={isImpersonating ? 'claim-actions-student-only' : undefined}
          onClick={() => setMode('change')}>{t('activity.change', 'Change my selection')}</button>
        <button type="button" className="btn btn-outline-danger" disabled={isImpersonating} aria-describedby={isImpersonating ? 'claim-actions-student-only' : undefined}
          onClick={() => setMode('withdraw')}>{t('activity.withdraw', 'Withdraw my claim')}</button>
      </div>
      {isImpersonating && <p id="claim-actions-student-only" className="small text-secondary mt-2 mb-0">{t('impersonation.studentOnly', 'Only the student can submit, withdraw or change a claim.')}</p>}
      <ConfirmModal open={mode !== null} danger={mode === 'withdraw'} busy={busy} confirmDisabled={!reason || (mode === 'change' && !newSlug)} onCancel={close} onConfirm={() => void confirm()}
        title={mode === 'withdraw' ? t('activity.withdrawTitle', 'Withdraw your claim?') : t('activity.changeTitle', 'Change your selection?')}
        confirmLabel={mode === 'withdraw' ? t('activity.withdraw', 'Withdraw my claim') : t('activity.changeConfirm', 'Change selection')}>
        {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
        <p>{mode === 'withdraw' ? t('activity.withdrawBody', 'The college will be told. You can still claim another spot before the deadline.') : t('activity.changeBody', 'Your claim is withdrawn and the new college is told.')}</p>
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
            {a.tracker && <SectionCard accent title={t('claim.progress', 'Claim progress')} footer={active ? <ClaimActions claimNumber={active.claimNumber} currentSlug={active.offer.slug} /> : undefined}><ClaimTracker tracker={a.tracker} /></SectionCard>}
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
