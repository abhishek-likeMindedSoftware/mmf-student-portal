import { DateText, type StudentDocumentDto } from '@shared';
import { useTranslation } from 'react-i18next';
import { useDeleteDocumentMutation } from '../../api';
import { openDocument } from './openDocument';

const kb = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

export function DocumentList({ docs, removable }: { docs: StudentDocumentDto[]; removable?: boolean }) {
  const { t } = useTranslation();
  const [remove, { isLoading }] = useDeleteDocumentMutation();
  if (docs.length === 0) return <p className="text-secondary mb-0">{t('docs.none', 'Nothing here yet.')}</p>;
  return (
    <ul className="list-group list-group-flush">
      {docs.map(d => (
        <li key={d.id} className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2">
          <div className="text-break">
            <i className="bi bi-file-earmark-text me-2" aria-hidden="true" />
            <button type="button" className="btn btn-link p-0 align-baseline text-start" onClick={() => void openDocument(d.id, d.fileName)}>{d.fileName}</button>
            <div className="small text-secondary">{kb(d.sizeBytes)} · <DateText value={d.uploadedAt} /></div>
          </div>
          {removable && d.canRemove && <button type="button" className="btn btn-sm btn-outline-danger" disabled={isLoading} onClick={() => void remove(d.id)} aria-label={t('docs.removeFile', 'Remove {{name}}', { name: d.fileName })}>{t('docs.remove', 'Remove')}</button>}
        </li>
      ))}
    </ul>
  );
}
