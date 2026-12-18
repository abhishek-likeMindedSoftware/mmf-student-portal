import { isApiError, type OfferDetailDto } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useCurrentClaimQuery, useStartClaimMutation } from '../../api';
import { ConfirmModal, errorText } from '../../components';
import { ContactDhe } from '../help/ContactDhe';

/**
 * "Claim my spot" for an offer, or the reason it is not available. If a draft exists for another college it asks
 * before discarding it (CLAIM_DRAFT_EXISTS, plan 11). Starting a claim opens the wizard.
 */
export function ClaimButton({ offer, accent, block, compact }: {
  offer: Pick<OfferDetailDto, 'slug' | 'claimability' | 'additionalStepNote'>; accent?: boolean; block?: boolean;
  /** In a list of colleges the page explains a closed window once, so each row only names the reason and links to Help. */
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const [start, { isLoading, error, reset }] = useStartClaimMutation();
  const draft = useCurrentClaimQuery().data;
  const [askDiscard, setAskDiscard] = useState(false);

  const run = async (discardDraft?: boolean) => {
    try { await start({ offerSlug: offer.slug, discardDraft }).unwrap(); setAskDiscard(false); nav('/portal/claim'); }
    catch (e) { if (isApiError(e) && e.errorCode === 'CLAIM_DRAFT_EXISTS') setAskDiscard(true); }
  };

  // Only DHE can help after the window closes or when claiming again is off: show how to reach them, not a dead end.
  const reason = offer.claimability.reasonCode;
  const needsDhe = reason === 'CLAIM_WINDOW_CLOSED' || reason === 'CLAIM_AFTER_WITHDRAWAL_NOT_ALLOWED';
  if (compact && needsDhe) {
    return (
      <div className="mmf-actionbox" role="status">
        <i className="bi bi-info-circle-fill" aria-hidden="true" />
        <div>
          <strong>{reason === 'CLAIM_WINDOW_CLOSED' ? t('claim.closedTitle', 'Claiming is not open') : t('claim.againTitle', 'Contact DHE to claim again')}</strong>
          <span><Link to="/portal/help">{t('contact.help', 'See how to contact DHE')}</Link></span>
        </div>
      </div>
    );
  }
  if (reason === 'CLAIM_WINDOW_CLOSED') {
    return <ContactDhe title={t('claim.closedTitle', 'Claiming is not open')} message={t('claim.closedText', 'The claim window is not open right now. Contact DHE if you need help with your spot.')} />;
  }
  if (reason === 'CLAIM_AFTER_WITHDRAWAL_NOT_ALLOWED') {
    return <ContactDhe title={t('claim.againTitle', 'Contact DHE to claim again')} message={t('claim.againText', 'You withdrew your claim, so DHE needs to help you claim a spot at another college.')} />;
  }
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
