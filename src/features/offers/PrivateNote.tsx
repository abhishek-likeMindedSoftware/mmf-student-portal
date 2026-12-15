import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSaveNoteMutation } from '../../api';
import { SavedIndicator } from '../../components';

/** A note only the student can see. Saves 800 ms after typing stops. */
export function PrivateNote({ slug, initial }: { slug: string; initial: string | null }) {
  const { t } = useTranslation();
  const [note, setNote] = useState(initial ?? '');
  const [saved, setSaved] = useState<string | null>(null);
  const [save, { isLoading }] = useSaveNoteMutation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const id = setTimeout(() => void save({ slug, note }).unwrap().then(() => setSaved(new Date().toISOString())), 800);
    return () => clearTimeout(id);
  }, [note, slug, save]);
  return (
    <div>
      <label className="form-label fw-semibold" htmlFor="private-note">{t('offer.note', 'My notes')}</label>
      <textarea id="private-note" className="form-control" rows={4} maxLength={2000} value={note} onChange={e => setNote(e.target.value)} aria-describedby="note-hint" />
      <div className="d-flex justify-content-between"><div id="note-hint" className="form-text">{t('offer.noteHint', 'Only you can see this.')}</div><SavedIndicator lastSavedAt={saved} saving={isLoading} /></div>
    </div>
  );
}
