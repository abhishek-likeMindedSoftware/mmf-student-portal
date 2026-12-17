import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { useOpenFamilyLinkMutation } from '../../api';
import { PageHeader, SectionCard } from '../../components';

/** A parent or guardian opens the secure link they were sent. No account: the link starts a short session, then they land on their page. */
export function OpenLinkPage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { token = '' } = useParams();
  const [open, { error }] = useOpenFamilyLinkMutation();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void open(token).unwrap().then(s => nav(s.consentClaimNumber ? `/family/consent/${s.consentClaimNumber}` : '/family', { replace: true, state: s.justRegistered ? { welcome: { guardianName: s.guardianName, studentFirstName: s.studentFirstName } } : undefined })).catch(() => undefined);
  }, [token, open, nav]);

  return (
    <div className="mx-auto" style={{ maxWidth: 560 }}>
      <PageHeader title={t('invite.title', 'Family invitation')} />
      {error ? <LinkEnded /> : <SectionCard><p className="mb-0" role="status">{t('invite.opening', 'Opening your link…')}</p></SectionCard>}
    </div>
  );
}

/** The one message for a link that is wrong, expired or taken back: it never says which. */
export function LinkEnded() {
  const { t } = useTranslation();
  return (
    <SectionCard accent>
      <p className="fw-semibold">{t('invite.endedTitle', 'This link no longer works')}</p>
      <p className="mb-0">{t('invite.ended', 'It may have expired or been replaced. Ask the student to send you a new link from their Family Access page.')}</p>
    </SectionCard>
  );
}
