import { useId, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useOverlay } from './useOverlay';

interface Props { title: string; open: boolean; onSave: () => void; onCancel: () => void; saving?: boolean; saveLabel?: string; saveDisabled?: boolean; children: ReactNode }

/** The add and edit container: a centred popup (full width on phones) with a fixed header and footer. Name kept so callers did not change. */
export function EditOffcanvas({ title, open, onSave, onCancel, saving, saveLabel, saveDisabled, children }: Props) {
  const { t } = useTranslation();
  const titleId = useId();
  const ref = useOverlay<HTMLDivElement>(open, onCancel);
  if (!open) return null;
  const submit = (e: FormEvent) => { e.preventDefault(); onSave(); };
  return createPortal(
    <>
      <div className="modal-backdrop fade show" role="presentation" onClick={onCancel} />
      <div className="modal fade show d-block mmf-formmodal" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onCancel(); }}>
        <div ref={ref} className="modal-dialog modal-dialog-centered modal-dialog-scrollable" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
          <form onSubmit={submit} className="modal-content" noValidate>
            <div className="modal-header">
              <h2 className="modal-title h5" id={titleId}>{title}</h2>
              <button type="button" className="btn-close" aria-label={t('common.close', 'Close')} onClick={onCancel} />
            </div>
            <div className="modal-body">{children}</div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>{t('common.cancel', 'Cancel')}</button>
              <button type="submit" className="btn btn-primary" disabled={saving || saveDisabled}>
                {saving && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}{saveLabel ?? t('common.save', 'Save')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>,
    document.body,
  );
}
