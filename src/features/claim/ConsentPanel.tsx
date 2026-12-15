import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import type { ClaimDto } from '@shared';
import { useDemoLoginMutation } from '../../api';
import { landingPathFor, useAuth } from '../../app/hooks';

const DEMO = import.meta.env.VITE_DEMO === 'true';

/**
 * Shown on the review page when the student is under 18: who was asked, what is happening, and what to do next.
 * In the demo there is also a shortcut that signs in as the parent so the story can be followed without leaving the page.
 */
export function ConsentPanel({ claim }: { claim: ClaimDto }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { startSession, endSession } = useAuth();
  const [demoLogin, { isLoading }] = useDemoLoginMutation();
  const c = claim.guardianConsent;
  if (!claim.requiresGuardianConsent || c.status === 'NotNeeded') return null;

  const asParent = async () => { const res = await demoLogin('ana').unwrap(); endSession(); nav(landingPathFor(startSession(res)), { replace: true }); };

  if (c.status === 'Given') {
    return <div className="mmf-consent done" role="status"><i className="bi bi-patch-check-fill" aria-hidden="true" /><div><strong>{t('consent.panelDone', 'Your parent or guardian gave consent')}</strong><span>{c.guardianName}</span></div></div>;
  }
  return (
    <section className="mmf-consent" aria-labelledby="consent-h">
      <i className="bi bi-people-fill" aria-hidden="true" />
      <div className="body">
        <h2 id="consent-h" className="h6">{t('consent.panelTitle', 'A parent or guardian needs to say yes')}</h2>
        {c.status === 'Requested' ? (
          <p>{t('consent.panelRequested', 'You are under 18, so we asked {{who}} to give consent. We emailed them a link. When they agree, come back here and send your claim.', { who: c.guardianName ?? t('consent.yourGuardian', 'your parent or guardian') })}</p>
        ) : (
          <p>{t('consent.panelNeed', 'You are under 18, so a parent or guardian must give consent before you can send your claim. Invite one in Family Access; we will ask them for consent.')}</p>
        )}
        <div className="d-flex flex-wrap gap-2">
          {c.status === 'NeedGuardian' && <Link to="/portal/family" className="btn btn-primary btn-sm">{t('claim.askGuardian', 'Invite a parent or guardian')}</Link>}
          {DEMO && <button type="button" className="btn btn-outline-secondary btn-sm" disabled={isLoading} onClick={() => void asParent()}><i className="bi bi-box-arrow-in-right me-2" aria-hidden="true" />{t('consent.demoAsParent', 'Demo: sign in as the parent to give consent')}</button>}
        </div>
      </div>
    </section>
  );
}
