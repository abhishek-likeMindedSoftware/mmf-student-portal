import { useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useOverlay } from './useOverlay';

interface Props { title: string; open: boolean; onConfirm: () => void; onCancel: () => void; confirmLabel?: string; danger?: boolean; busy?: boolean; confirmDisabled?: boolean; size?: 'sm' | 'lg'; children: ReactNode }

export function ConfirmModal({ title, open, onConfirm, onCancel, confirmLabel, danger, busy, confirmDisabled, size, children }: Props) {
  const { t } = useTranslation();
  const titleId = useId();
  const ref = useOverlay<HTMLDivElement>(open, onCancel);
  if (!open) return null;
  return createPortal(
    <>
      <div className="modal-backdrop fade show" />
      <div className="modal fade show d-block" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onCancel(); }}>
        <div ref={ref} className={`modal-dialog modal-dialog-centered ${size ? `modal-${size}` : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title h5" id={titleId}>{title}</h2>
              <button type="button" className="btn-close" aria-label={t('common.close', 'Close')} onClick={onCancel} />
            </div>
            <div className="modal-body">{children}</div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>{t('common.cancel', 'Cancel')}</button>
              <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy || confirmDisabled}>
                {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}{confirmLabel ?? t('common.confirm', 'Confirm')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
