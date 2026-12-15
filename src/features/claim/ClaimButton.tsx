import { isApiError, type OfferDetailDto } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useCurrentClaimQuery, useStartClaimMutation } from '../../api';
import { ConfirmModal, errorText } from '../../components';

/**
 * "Claim my spot" for an offer, or the reason it is not available. If a draft exists for another college it asks
 * before discarding it (CLAIM_DRAFT_EXISTS, plan 11). Starting a claim opens the wizard.
 */
export function ClaimButton({ offer, accent, block }: { offer: Pick<OfferDetailDto, 'slug' | 'claimability' | 'additionalStepNote'>; accent?: boolean; block?: boolean }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const [start, { isLoading, error, reset }] = useStartClaimMutation();
  const draft = useCurrentClaimQuery().data;
  const [askDiscard, setAskDiscard] = useState(false);

  const run = async (discardDraft?: boolean) => {
    try { await start({ offerSlug: offer.slug, discardDraft }).unwrap(); setAskDiscard(false); nav('/portal/claim'); }
    catch (e) { if (isApiError(e) && e.errorCode === 'CLAIM_DRAFT_EXISTS') setAskDiscard(true); }
  };

  if (!offer.claimability.canClaim) {
    return (
      <div className="mmf-actionbox" role="status">
        <i className="bi bi-exclamation-circle-fill" aria-hidden="true" />
        <div><strong>{t('claim.actionNeeded', 'Action needed')}</strong><span>{offer.additionalStepNote ?? offer.claimability.reasonText}</span></div>
      </div>
    );
  }
  return (
    <>
      <button type="button" className={`btn btn-primary ${block ? 'w-100' : ''} ${accent ? 'btn-lg' : ''}`} disabled={isLoading} onClick={() => void run()}>
        <i className="bi bi-flag me-2" aria-hidden="true" />{t('claim.cta', 'Claim my spot')}
      </button>
      {error && !askDiscard && <div className="text-danger small mt-2" role="alert">{errorText(error, t)}</div>}
      <ConfirmModal title={t('claim.discardTitle', 'Discard your claim in progress?')} open={askDiscard} danger busy={isLoading} confirmLabel={t('claim.discard', 'Discard and start new')}
        onCancel={() => { setAskDiscard(false); reset(); }} onConfirm={() => void run(true)}>
        {t('claim.discardBody', 'You have an unfinished claim for {{college}}. Starting a new one discards it.', { college: draft?.offer.institution.shortName ?? '' })}
      </ConfirmModal>
    </>
  );
}
