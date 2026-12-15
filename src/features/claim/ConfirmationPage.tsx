import { DateText } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { useClaimEmailQuery, useConfirmationQuery } from '../../api';
import { apiClient } from '../../api/apiClient';
import { CollegeStrip } from './CollegeStrip';
import { ClaimTracker, ConfirmModal, Markdown, PageHeader, QueryBoundary, SectionCard } from '../../components';

function EmailModal({ claimNumber, open, onClose }: { claimNumber: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const q = useClaimEmailQuery(claimNumber, { skip: !open });
  return (
    <ConfirmModal title={q.data?.subject ?? t('claim.email', 'Your confirmation email')} open={open} onConfirm={onClose} onCancel={onClose} confirmLabel={t('common.close', 'Close')} size="lg">
      {/* The email is rendered in a sandboxed frame so its markup can never touch the page. */}
      {q.data && <iframe title={t('claim.emailFrame', 'Email we sent you')} sandbox="" srcDoc={q.data.html} className="w-100 border rounded" style={{ height: 420 }} />}
    </ConfirmModal>
  );
}

export function ConfirmationPage() {
  const { t } = useTranslation();
  const { claimNumber = '' } = useParams();
  const q = useConfirmationQuery(claimNumber);
  const [showEmail, setShowEmail] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  const download = async () => {
    try {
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
            </div>
            <div className="col-lg-5">
              <SectionCard title={t('claim.details', 'Your claim')}>
                <dl className="mb-3">
                  <dt className="small text-secondary fw-normal">{t('claim.program', 'Program')}</dt><dd>{c.claim.programUndecided ? t('claim.undecided', 'I am not sure yet') : c.claim.programs.find(p => p.code === c.claim.programCode)?.name ?? c.claim.offer.programName ?? '—'}</dd>
                  <dt className="small text-secondary fw-normal">{t('claim.term', 'Start term')}</dt><dd>{c.claim.term.name}</dd>
                  <dt className="small text-secondary fw-normal">{t('claim.submittedAt', 'Submitted')}</dt><dd><DateText value={c.claim.submittedAt} /></dd>
                </dl>
                <div className="d-grid gap-2">
                  <button type="button" className="btn btn-outline-primary" onClick={() => setShowEmail(true)} disabled={!c.emailSentAt}><i className="bi bi-envelope me-2" aria-hidden="true" />{t('claim.viewEmail', 'View the email we sent')}</button>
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
