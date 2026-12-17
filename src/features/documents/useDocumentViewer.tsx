import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { DocumentPreviewModal } from '../../components/DocumentPreviewModal';
import { documentViewUrl, downloadDocument, type DocumentSource } from './openDocument';

interface Open { id: string; fileName: string; contentType: string; src: string | null; loading: boolean; failed: boolean }

/**
 * View (pop-up frame) and download for stored files, wherever the portal lists them. Render `viewer` once next to the
 * buttons; `error` is true when a download failed.
 */
export function useDocumentViewer(): {
  view: (id: string, fileName: string, contentType: string) => Promise<void>;
  download: (id: string, fileName: string) => Promise<void>;
  viewer: ReactNode;
  error: boolean;
} {
  const [open, setOpen] = useState<Open | null>(null);
  const [error, setError] = useState(false);
  const source = useRef<DocumentSource | null>(null);
  // A close while the link is still loading must not show the file afterwards.
  const attempt = useRef(0);

  const release = useCallback(() => { source.current?.release(); source.current = null; }, []);
  useEffect(() => release, [release]);

  const download = useCallback(async (id: string, fileName: string) => {
    setError(false);
    try { await downloadDocument(id, fileName); } catch { setError(true); }
  }, []);

  const view = useCallback(async (id: string, fileName: string, contentType: string) => {
    const mine = ++attempt.current;
    setError(false);
    setOpen({ id, fileName, contentType, src: null, loading: true, failed: false });
    try {
      const opened = await documentViewUrl(id);
      if (mine !== attempt.current) { opened.release(); return; }
      release();
      source.current = opened;
      setOpen(o => o && { ...o, src: opened.url, loading: false });
    } catch {
      if (mine === attempt.current) setOpen(o => o && { ...o, loading: false, failed: true });
    }
  }, [release]);

  const close = useCallback(() => { attempt.current += 1; release(); setOpen(null); }, [release]);

  const viewer = open && (
    <DocumentPreviewModal title={open.fileName} contentType={open.contentType} src={open.src} loading={open.loading} failed={open.failed}
      onDownload={() => void download(open.id, open.fileName)} onClose={close} />
  );
  return { view, download, viewer, error };
}
