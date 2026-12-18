import { DateText } from '@shared';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useClaimEmailQuery, useConfirmationQuery, useGenerateLetterMutation, useLettersQuery, useWelcomeEmailOpenedMutation } from '../../api';
import { apiClient } from '../../api/apiClient';
import { downloadDocument } from '../documents/openDocument';
import { AcceptedAgreements } from './AcceptedAgreements';
import { CollegeStrip } from './CollegeStrip';
import { programNames } from './steps';
import { ClaimTracker, ConfirmModal, Markdown, PageHeader, QueryBoundary, SectionCard } from '../../components';

function EmailModal({ claimNumber, open, onClose }: { claimNumber: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const q = useClaimEmailQuery(claimNumber, { skip: !open });
  return (
    <ConfirmModal title={q.data?.subject ?? t('claim.email', 'Your confirmation email')} open={open} onConfirm={onClose} onCancel={onClose} confirmLabel={t('common.close', 'Close')} size="lg">
      {/* The email is rendered in a sandboxed frame so its markup can never touch the page. */}
      {q.data && <iframe title={t('claim.emailFrame', 'Your confirmation email')} sandbox="" srcDoc={q.data.html} className="w-100 border rounded" style={{ height: 420 }} />}
    </ConfirmModal>
  );
}

export function ConfirmationPage() {
  const { t } = useTranslation();
  const { claimNumber = '' } = useParams();
  const q = useConfirmationQuery(claimNumber);
  // Arriving from the link in the confirmation email ticks "Watch for your welcome email", once.
  const [params, setParams] = useSearchParams();
  const [emailOpened] = useWelcomeEmailOpenedMutation();
  const fromEmail = params.get('from') === 'email';
  const reported = useRef(false);
  useEffect(() => {
    if (!fromEmail || reported.current) return;
    reported.current = true;
    void emailOpened().unwrap().catch(() => undefined).finally(() => setParams({}, { replace: true }));
  }, [fromEmail, emailOpened, setParams]);
  const [showEmail, setShowEmail] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  const [generate] = useGenerateLetterMutation();
  const letters = useLettersQuery();
  const receipt = letters.data?.find(l => l.code === 'claim_receipt' && l.subject.endsWith(`(${claimNumber})`));

  const download = async () => {
    setDownloadError(false);
    try {
      // The published "Claim receipt" template; the built-in one-page receipt when none is published.
      try {
        if (!receipt) throw new Error('No published receipt template.');
        const letter = await generate({ code: receipt.code, sourceId: receipt.sourceId }).unwrap();
        await downloadDocument(letter.id, `claim-receipt-${claimNumber}.pdf`);
        return;
      } catch { /* fall back below */ }
      const res = await apiClient.get<Blob>(`/portal/claims/${claimNumber}/receipt`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a'); a.href = url; a.download = `claim-receipt-${claimNumber}.pdf`; a.click(); URL.revokeObjectURL(url);
    } catch { setDownloadError(true); }
  };

  return (
    <QueryBoundary query={q} lines={6}>
      {c => (
        <>
          <PageHeader title={t('claim.confirmed', 'You claimed your spot at {{college}}', { college: c.claim.offer.institution.shortName })} subtitle={`${t('claim.number', 'Claim number')} ${c.claim.claimNumber}`} />
          <CollegeStrip institution={c.claim.offer.institution} program={c.claim.offer.programName} />
          <div className="row g-3">
            <div className="col-lg-7 d-grid gap-3 align-content-start">
              <SectionCard accent title={t('claim.progress', 'Claim progress')}><ClaimTracker tracker={c.tracker} /></SectionCard>
              <SectionCard title={c.nextSteps.title ?? t('claim.nextSteps', 'What happens next')}><Markdown text={c.nextSteps.bodyMarkdown} /></SectionCard>
              <AcceptedAgreements claim={c.claim} />
            </div>
            <div className="col-lg-5">
              <SectionCard title={t('claim.details', 'Your claim')}>
                <dl className="mb-3">
                  <dt className="small text-secondary fw-normal">{programNames(c.claim).length > 1 ? t('claim.programs', 'Programs') : t('claim.program', 'Program')}</dt><dd>{c.claim.programUndecided ? t('claim.undecided', 'I am not sure yet') : programNames(c.claim).join(', ') || c.claim.offer.programName || '—'}</dd>
                  <dt className="small text-secondary fw-normal">{t('claim.term', 'Start term')}</dt><dd>{c.claim.term.name}</dd>
                  <dt className="small text-secondary fw-normal">{t('claim.submittedAt', 'Submitted')}</dt><dd><DateText value={c.claim.submittedAt} /></dd>
                </dl>
                <div className="d-grid gap-2">
                  <button type="button" className="btn btn-outline-primary" onClick={() => setShowEmail(true)}><i className="bi bi-envelope me-2" aria-hidden="true" />{t('claim.viewEmail', 'Read your confirmation email')}</button>
                  <button type="button" className="btn btn-outline-primary" onClick={() => void download()}><i className="bi bi-download me-2" aria-hidden="true" />{t('claim.receipt', 'Download receipt (PDF)')}</button>
                  {downloadError && <div className="text-danger small" role="alert">{t('errors.SERVER_ERROR', 'Something went wrong. Please try again.')}</div>}
                  <Link to="/portal/activity" className="btn btn-link">{t('claim.change', 'Change or withdraw my claim')}</Link>
                </div>
              </SectionCard>
            </div>
          </div>
          <EmailModal claimNumber={claimNumber} open={showEmail} onClose={() => setShowEmail(false)} />
        </>
      )}
    </QueryBoundary>
  );
}
