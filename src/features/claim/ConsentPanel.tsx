import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { ClaimDto, ConsentRequestDto } from '@shared';
import { useAskConsentMutation } from '../../api';
import { errorText } from '../../components';
import { CopyLink } from '../family/CopyLink';

/**
 * Shown on the review page when the student is under 18: who can be asked, what is happening, and what to do next.
 * Nothing is emailed in this demo: asking makes a secure link for this one claim, and the student copies it to their guardian.
 */
export function ConsentPanel({ claim }: { claim: ClaimDto }) {
  const { t } = useTranslation();
  const [ask, { isLoading, error }] = useAskConsentMutation();
  const [sent, setSent] = useState<ConsentRequestDto | null>(null);
  const c = claim.guardianConsent;
  if (!claim.requiresGuardianConsent || c.status === 'NotNeeded') return null;

  const who = c.guardianName ?? t('consent.yourGuardian', 'your parent or guardian');
  const send = async () => { if (c.guardianAccessId) setSent(await ask({ claimNumber: claim.claimNumber, guardianAccessId: c.guardianAccessId }).unwrap()); };

  if (c.status === 'Given') {
    return <div className="mmf-consent done" role="status"><i className="bi bi-patch-check-fill" aria-hidden="true" /><div><strong>{t('consent.panelDone', 'Your parent or guardian gave consent')}</strong><span>{who}</span></div></div>;
  }
  return (
    <section className="mmf-consent" aria-labelledby="consent-h">
      <i className="bi bi-people-fill" aria-hidden="true" />
      <div className="body">
        <h2 id="consent-h" className="h6">{t('consent.panelTitle', 'A parent or guardian needs to say yes')}</h2>
        {c.status === 'NeedGuardian' && <p>{t('consent.panelNeed', 'You are under 18, so a parent or guardian must give consent before you can send your claim. Invite one in Family Access, then ask them here.')}</p>}
        {c.status === 'NotAsked' && <p>{t('consent.panelNotAsked', 'You are under 18, so {{who}} must give consent before you can send your claim. Ask them to consent: you get a secure link to send them.', { who })}</p>}
        {c.status === 'Requested' && <p>{t('consent.panelRequested', 'You asked {{who}} to give consent. When they agree, come back here and send your claim. Lost the link? Ask again to make a new one.', { who })}</p>}
        {c.status === 'Declined' && <p>{t('consent.panelDeclined', '{{who}} did not give consent. Talk with them, then ask again when you are ready.', { who })}</p>}
        {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
        {sent?.link && <CopyLink link={sent.link} title={t('consent.linkFor', 'Link for {{who}}', { who })} />}
        <div className="d-flex flex-wrap gap-2">
          {c.status === 'NeedGuardian' && <Link to="/portal/family" className="btn btn-primary btn-sm">{t('claim.askGuardian', 'Invite a parent or guardian')}</Link>}
          {c.guardianAccessId && c.status !== 'NeedGuardian' && (
            <button type="button" className="btn btn-primary btn-sm" disabled={isLoading} onClick={() => void send()}>
              <i className="bi bi-link-45deg me-2" aria-hidden="true" />{c.status === 'Requested' || c.status === 'Declined' ? t('consent.askAgain', 'Ask again') : t('consent.ask', 'Ask {{who}} to consent', { who })}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
