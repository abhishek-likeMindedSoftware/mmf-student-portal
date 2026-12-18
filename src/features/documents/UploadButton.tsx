import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUploadDocumentMutation } from '../../api';
import { BusyOverlay, errorText } from '../../components';

interface Rules { maxMegabytes: number; allowedTypes: string[] }

/** Picks a file, checks type and size the same way the server does, then uploads it. */
export function UploadButton({ rules, requestId, label }: { rules: Rules; requestId?: string; label: string }) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState('');
  const [upload, { isLoading, error }] = useUploadDocumentMutation();

  const pick = async (file: File | undefined) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!rules.allowedTypes.includes(ext)) return setLocalError(t('errors.DOC_TYPE_NOT_ALLOWED', 'Upload a PDF, JPG or PNG file.'));
    if (file.size > rules.maxMegabytes * 1024 * 1024) return setLocalError(t('errors.DOC_TOO_LARGE', 'That file is over {{n}} MB.', { n: rules.maxMegabytes }));
    setLocalError('');
    await upload({ file, requestId }).unwrap().catch(() => undefined);
    if (input.current) input.current.value = '';
  };

  return (
    <div>
      <input ref={input} type="file" className="visually-hidden" tabIndex={-1} aria-hidden="true" accept={rules.allowedTypes.map(x => `.${x}`).join(',')} onChange={e => void pick(e.target.files?.[0])} />
      <button type="button" className="btn btn-primary btn-sm" disabled={isLoading} onClick={() => input.current?.click()}>
        {isLoading ? <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" /> : <i className="bi bi-upload me-2" aria-hidden="true" />}{label}
      </button>
      <BusyOverlay show={isLoading} message={t('docs.uploading', 'Uploading your file. Please wait.')} />
      {(localError || error) && <div className="text-danger small mt-1" role="alert">{localError || errorText(error, t)}</div>}
    </div>
  );
}
