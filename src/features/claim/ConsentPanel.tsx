import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClaimDto, ConsentRequestDto } from '@shared';
import { useAskConsentMutation } from '../../api';
import { errorText } from '../../components';
import { AddGuardianOffcanvas } from './AddGuardianOffcanvas';

/**
 * Shown on the review page when the student is under 18: who can be asked, what is happening, and what to do next.
 * Asking emails the guardian a secure link for this one claim; the link is never shown to the student.
 */
export function ConsentPanel({ claim }: { claim: ClaimDto }) {
  const { t } = useTranslation();
  const [ask, { isLoading, error }] = useAskConsentMutation();
  const [sent, setSent] = useState<ConsentRequestDto | null>(null);
  const [adding, setAdding] = useState(false);
  const [addedEmail, setAddedEmail] = useState<string | null>(null);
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
        {c.status === 'NeedGuardian' && <p>{t('consent.panelNeed', 'You are under 18, so a parent or guardian must give consent before you can send your claim. Add one here and we will email them to register and give consent.')}</p>}
        {c.status === 'NotAsked' && <p>{t('consent.panelNotAsked', 'You are under 18, so {{who}} must give consent before you can send your claim. Ask them to consent and we will email them.', { who })}</p>}
        {c.status === 'Requested' && <p>{t('consent.panelRequested', 'You asked {{who}} to give consent. When they agree, come back here and send your claim. Did they miss the email? Ask again to send a new one.', { who })}</p>}
        {c.status === 'Declined' && <p>{t('consent.panelDeclined', '{{who}} did not give consent. Talk with them, then ask again when you are ready.', { who })}</p>}
        {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
        {addedEmail && <div className="alert alert-success" role="status">{t('consent.addedEmailed', 'We emailed {{email}}. They will register and then see the consent page. Come back here when they agree.', { email: addedEmail })}</div>}
        {sent && <div className="alert alert-success" role="status">{t('consent.emailed', 'We emailed {{who}}.', { who })}</div>}
        <div className="d-flex flex-wrap gap-2">
          {c.status === 'NeedGuardian' && <button type="button" className="btn btn-primary btn-sm" onClick={() => setAdding(true)}><i className="bi bi-person-plus me-2" aria-hidden="true" />{t('consent.addAsk', 'Add a parent or guardian and ask for consent')}</button>}
          {c.guardianAccessId && c.status !== 'NeedGuardian' && (
            <button type="button" className="btn btn-primary btn-sm" disabled={isLoading} onClick={() => void send()}>
              <i className="bi bi-link-45deg me-2" aria-hidden="true" />{c.status === 'Requested' || c.status === 'Declined' ? t('consent.askAgain', 'Ask again') : t('consent.ask', 'Ask {{who}} to consent', { who })}
            </button>
          )}
        </div>
      </div>
      <AddGuardianOffcanvas claimNumber={claim.claimNumber} open={adding} onClose={() => setAdding(false)} onSent={setAddedEmail} />
    </section>
  );
}
