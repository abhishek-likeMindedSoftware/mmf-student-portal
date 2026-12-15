import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * A secure link to hand to a parent or guardian. Nothing is emailed in this demo, so the student copies it and sends it themselves.
 * The server keeps only a fingerprint of the link, so this is the only time it can be shown.
 */
export function CopyLink({ link, title, onClose }: { link: string; title: string; onClose?: () => void }) {
  const { t } = useTranslation();
  const id = useId();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); } catch { document.getElementById(id)?.focus(); (document.getElementById(id) as HTMLInputElement | null)?.select(); }
    setCopied(true);
  };
  return (
    <div className="alert alert-success" role="status">
      <div className="d-flex justify-content-between gap-2"><strong>{title}</strong>{onClose && <button type="button" className="btn-close" aria-label={t('common.close', 'Close')} onClick={onClose} />}</div>
      <p className="mb-2 small">{t('family.linkHelp', 'Send this link to them yourself, by text or email. It works until it expires, and only for them. Copy it now: you will not be able to see it again.')}</p>
      <div className="input-group">
        <input id={id} className="form-control" readOnly value={link} onFocus={e => e.currentTarget.select()} aria-label={t('family.linkLabel', 'Secure link')} />
        <button type="button" className="btn btn-primary" onClick={() => void copy()}><i className={`bi bi-${copied ? 'check2' : 'clipboard'} me-2`} aria-hidden="true" />{copied ? t('family.copied', 'Copied') : t('family.copy', 'Copy link')}</button>
      </div>
    </div>
  );
}
