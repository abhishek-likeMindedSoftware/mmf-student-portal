import { useState } from 'react';
import { DateText, StatusBadge } from '@shared';
import { useTranslation } from 'react-i18next';
import { useDocumentsQuery } from '../../api';
import { PageHeader, QueryBoundary, SectionCard } from '../../components';
import { DocumentList } from './DocumentList';
import { LettersCard } from './LettersCard';
import { UploadButton } from './UploadButton';

type Tab = 'requested' | 'uploads' | 'dhe';

export function DocumentsPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('requested');
  const q = useDocumentsQuery();
  return (
    <>
      <PageHeader title={t('nav.documents', 'Documents')} subtitle={t('docs.subtitle', 'PDF, JPG or PNG files, up to 10 MB each.')} />
      <QueryBoundary query={q} lines={6}>
        {d => (
          <>
            <ul className="nav mmf-tabs mb-3" role="tablist" aria-label={t('nav.documents', 'Documents')}>
              {([
                ['requested', t('docs.requested', 'Requested by colleges'), d.requested.filter(r => r.status === 'Requested' || r.status === 'Returned').length],
                ['uploads', t('docs.yours', 'Your uploads'), d.uploads.length],
                ['dhe', t('docs.fromDhe', 'From DHE'), d.fromDhe.length],
              ] as [Tab, string, number][]).map(([id, label, n]) => (
                <li key={id} className="nav-item" role="presentation">
                  <button type="button" role="tab" id={`doc-tab-${id}`} aria-selected={tab === id} aria-controls={`doc-panel-${id}`} className={`nav-link${tab === id ? ' active' : ''}`} onClick={() => setTab(id)}>
                    {label}{n > 0 && <span className="mmf-tabcount">{n}</span>}
                  </button>
                </li>
              ))}
            </ul>
            <div role="tabpanel" id={`doc-panel-${tab}`} aria-labelledby={`doc-tab-${tab}`}>
              {tab === 'dhe' && <div className="d-grid gap-3"><LettersCard /><SectionCard title={t('docs.fromDhe', 'From DHE')}><DocumentList docs={d.fromDhe} /></SectionCard></div>}
              {tab === 'requested' && <SectionCard title={t('docs.requested', 'Requested by colleges')}>
              {d.requested.length === 0 ? <p className="text-secondary mb-0">{t('docs.noneRequested', 'No colleges have asked for documents.')}</p> : (
                <ul className="list-group list-group-flush">
                  {d.requested.map(r => (
                    <li key={r.id} className="list-group-item px-0">
                      <div className="d-flex flex-wrap justify-content-between gap-2">
                        <div>
                          <div className="fw-semibold">{r.title} <span className="fw-normal text-secondary">· {r.requestedBy}</span></div>
                          {r.instructions && <div className="small text-secondary">{r.instructions}</div>}
                          {r.dueDate && <div className="small">{t('checklist.due', 'Due')} <DateText value={r.dueDate} format="date" /></div>}
                          {r.status === 'Returned' && r.returnReason && <div className="small text-danger"><i className="bi bi-exclamation-triangle me-1" aria-hidden="true" />{t('docs.returned', 'Returned')}: {r.returnReason}</div>}
                        </div>
                        <div className="d-flex flex-column align-items-end gap-2">
                          <StatusBadge status={r.status} />
                          {(r.status === 'Requested' || r.status === 'Returned') && <UploadButton rules={d.rules} requestId={r.id} label={r.status === 'Returned' ? t('docs.uploadAgain', 'Upload again') : t('docs.upload', 'Upload')} />}
                        </div>
                      </div>
                      {r.uploads.length > 0 && <div className="mt-2"><DocumentList docs={r.uploads} removable /></div>}
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>}
              {tab === 'uploads' && <SectionCard title={t('docs.yours', 'Your uploads')} headerActions={<UploadButton rules={d.rules} label={t('docs.uploadFile', 'Upload a file')} />}><DocumentList docs={d.uploads} removable /></SectionCard>}
            </div>
          </>
        )}
      </QueryBoundary>
    </>
  );
}
