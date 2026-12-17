import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGenerateLetterMutation, useLettersQuery } from '../../api';
import { SectionCard } from '../../components';
import { useDocumentViewer } from './useDocumentViewer';

/** The letters the student can create now, each a PDF from a published document template. */
export function LettersCard() {
  const { t } = useTranslation();
  const { data } = useLettersQuery(undefined, { refetchOnMountOrArgChange: true });
  const [generate, { isLoading }] = useGenerateLetterMutation();
  const [failed, setFailed] = useState(false);
  const { view, viewer } = useDocumentViewer();
  if (!data || data.length === 0) return null;

  const create = async (code: string, sourceId: string, title: string) => {
    setFailed(false);
    try {
      const letter = await generate({ code, sourceId }).unwrap();
      await view(letter.id, `${title}.pdf`, 'application/pdf');
    } catch {
      setFailed(true);
    }
  };

  return (
    <SectionCard title={t('docs.letters', 'Create a letter')}>
      <ul className="list-group list-group-flush">
        {data.map(l => (
          <li key={`${l.code}-${l.sourceId}`} className="list-group-item px-0 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div className="text-break">
              <div className="fw-semibold">{l.title}</div>
              <div className="small text-secondary">{l.subject}</div>
            </div>
            <button type="button" className="btn btn-outline-primary" disabled={isLoading} onClick={() => void create(l.code, l.sourceId, l.title)} aria-label={t('docs.createNamed', 'Create {{title}} for {{subject}}', { title: l.title, subject: l.subject })}>
              {t('docs.create', 'Create PDF')}
            </button>
          </li>
        ))}
      </ul>
      <div className="text-danger small" role="alert" aria-live="polite">{failed && t('errors.SERVER_ERROR', 'Something went wrong. Please try again.')}</div>
      {viewer}
    </SectionCard>
  );
}
