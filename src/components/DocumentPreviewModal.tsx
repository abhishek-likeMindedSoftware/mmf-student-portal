import { useId } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { isPreviewable } from './documentPreview';
import { useOverlay } from './useOverlay';

interface Props {
  title: string;
  contentType: string;
  /** The URL to load in the frame; null while it is being fetched. */
  src: string | null;
  loading: boolean;
  failed: boolean;
  onDownload: () => void;
  onClose: () => void;
}

/** A pop-up that shows one PDF or image in a frame, with Download. Escape and the backdrop close it. */
export function DocumentPreviewModal({ title, contentType, src, loading, failed, onDownload, onClose }: Props) {
  const { t } = useTranslation();
  const titleId = useId();
  const ref = useOverlay<HTMLDivElement>(true, onClose);
  return createPortal(
    <>
      <div className="modal-backdrop fade show" />
      <div className="modal fade show d-block" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
        <div ref={ref} className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable" role="dialog" aria-modal="true" aria-labelledby={titleId}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title h5 text-break" id={titleId}>{title}</h2>
              <button type="button" className="btn-close" aria-label={t('common.close', 'Close')} onClick={onClose} />
            </div>
            <div className="modal-body p-0" aria-live="polite">
              {loading && <div className="p-4 text-center text-secondary"><span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />{t('docs.loadingFile', 'Loading the file')}</div>}
              {failed && <p className="p-4 mb-0 text-danger" role="alert">{t('docs.openFailed', 'We could not open this file. Try again, or download it.')}</p>}
              {!loading && !failed && !isPreviewable(contentType) && <p className="p-4 mb-0 text-secondary">{t('docs.noPreview', 'This kind of file cannot be shown here. Download it to open it.')}</p>}
              {src && !failed && isPreviewable(contentType) && <iframe title={title} src={src} className="w-100 border-0 d-block" style={{ height: '75vh' }} />}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline-secondary" onClick={onClose}>{t('common.close', 'Close')}</button>
              <button type="button" className="btn btn-primary" onClick={onDownload}><i className="bi bi-download me-1" aria-hidden="true" />{t('docs.download', 'Download')}</button>
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
