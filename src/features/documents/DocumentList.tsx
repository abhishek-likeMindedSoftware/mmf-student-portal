import { DateText, type StudentDocumentDto } from '@shared';
import { useTranslation } from 'react-i18next';
import { useDeleteDocumentMutation } from '../../api';
import { isPreviewable } from '../../components/documentPreview';
import { useDocumentViewer } from './useDocumentViewer';

const kb = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

export function DocumentList({ docs, removable }: { docs: StudentDocumentDto[]; removable?: boolean }) {
  const { t } = useTranslation();
  const [remove, { isLoading }] = useDeleteDocumentMutation();
  const { view, download, viewer, error } = useDocumentViewer();
  if (docs.length === 0) return <p className="text-secondary mb-0">{t('docs.none', 'Nothing here yet.')}</p>;
  return (
    <>
    {error && <div className="text-danger small mb-2" role="alert">{t('errors.SERVER_ERROR', 'Something went wrong. Please try again.')}</div>}
    <ul className="list-group list-group-flush">
      {docs.map(d => (
        <li key={d.id} className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2">
          <div className="text-break">
            <i className="bi bi-file-earmark-text me-2" aria-hidden="true" />
            <span>{d.fileName}</span>
            <div className="small text-secondary">{kb(d.sizeBytes)} · <DateText value={d.uploadedAt} /></div>
          </div>
          <div className="d-flex align-items-center gap-1 flex-shrink-0">
            {isPreviewable(d.contentType) && <button type="button" className="btn btn-sm btn-outline-secondary" title={t('docs.view', 'View')} aria-label={t('docs.viewFile', 'View {{name}}', { name: d.fileName })} onClick={() => void view(d.id, d.fileName, d.contentType)}><i className="bi bi-eye" aria-hidden="true" /></button>}
            <button type="button" className="btn btn-sm btn-outline-primary" title={t('docs.download', 'Download')} aria-label={t('docs.downloadFile', 'Download {{name}}', { name: d.fileName })} onClick={() => void download(d.id, d.fileName)}><i className="bi bi-download" aria-hidden="true" /></button>
          </div>
          {removable && d.canRemove && <button type="button" className="btn btn-sm btn-outline-danger" disabled={isLoading} onClick={() => void remove(d.id)} aria-label={t('docs.removeFile', 'Remove {{name}}', { name: d.fileName })}>{t('docs.remove', 'Remove')}</button>}
        </li>
      ))}
    </ul>
    {viewer}
    </>
  );
}
