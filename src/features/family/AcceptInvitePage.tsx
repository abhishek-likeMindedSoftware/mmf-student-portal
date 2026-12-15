import { DateText } from '@shared';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { useAcceptInviteMutation, useInvitePreviewQuery, useGuardianSignInMutation } from '../../api';
import { useAuth } from '../../app/hooks';
import { errorText, PageHeader, QueryBoundary, SectionCard } from '../../components';

function MyMassGovSignIn({ token }: { token: string }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { startSession } = useAuth();
  const [signIn, { isLoading, error }] = useGuardianSignInMutation();
  const go = async () => { startSession(await signIn(token).unwrap()); nav(`/family/invite/${token}`, { replace: true }); };
  return (
    <>
      {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
      <button type="button" className="btn btn-mmg" disabled={isLoading} onClick={() => void go()}><i className="bi bi-shield-lock me-2" aria-hidden="true" />{t('auth.withMmg', 'Sign in with MyMassGov')}</button>
      <p className="small text-secondary mt-3 mb-0">{t('invite.mmgHint', 'Sign in with the MyMassGov account for the email the invitation was sent to. No account yet? Create one on MyMassGov first, then open this link again.')}</p>
    </>
  );
}

/** What a guardian sees when they open the link in the invite email (plan 11). */
export function AcceptInvitePage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { token = '' } = useParams();
  const { user } = useAuth();
  const q = useInvitePreviewQuery(token);
  const [accept, { isLoading, error }] = useAcceptInviteMutation();
  const isGuardian = !!user?.roles.includes('Guardian');
  return (
    <div className="mx-auto" style={{ maxWidth: 560 }}>
      <PageHeader title={t('invite.title', 'Family invitation')} />
      <QueryBoundary query={q}>
        {p => p.status === 'Expired' || p.status === 'Revoked' ? (
          <SectionCard><p className="mb-0">{t('invite.expired', 'This invitation has expired. Ask {{name}} to send a new one.', { name: p.studentFirstName })}</p></SectionCard>
        ) : (
          <SectionCard accent>
            <p>{t('invite.body', '{{name}} invited you to see their college plan as their {{relationship}}.', { name: p.studentFirstName, relationship: p.relationshipLabel.toLowerCase() })}</p>
            <p className="small text-secondary">{t('invite.sentTo', 'Sent to {{email}}. Expires', { email: p.inviteEmailMasked })} <DateText value={p.expiresAt} format="date" />.</p>
            {user && isGuardian ? (
              <>
                {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
                <button type="button" className="btn btn-primary" disabled={isLoading} onClick={async () => { await accept(token).unwrap(); nav('/family', { replace: true }); }}>{t('invite.accept', 'Accept the invitation')}</button>
              </>
            ) : user ? <p className="mb-0">{t('invite.wrongAccount', 'You are signed in as a student. Sign out, then open this link again.')}</p> : (
              <MyMassGovSignIn token={token} />
            )}
          </SectionCard>
        )}
      </QueryBoundary>
    </div>
  );
}
