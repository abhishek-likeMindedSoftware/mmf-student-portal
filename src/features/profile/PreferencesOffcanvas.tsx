import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PreferencesDto } from '@shared';
import { useLookupsQuery, usePreferencesQuery, useSavePreferencesMutation } from '../../api';
import { EditOffcanvas, errorText } from '../../components';
import { PreferencesForm } from './PreferencesForm';

export function PreferencesOffcanvas({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const prefs = usePreferencesQuery(undefined, { skip: !open }).data;
  const lookups = useLookupsQuery(undefined, { skip: !open }).data;
  const [save, { isLoading, error }] = useSavePreferencesMutation();
  const [draft, setDraft] = useState<PreferencesDto | null>(null);
  useEffect(() => { if (open && prefs) setDraft(prefs); }, [open, prefs]);
  return (
    <EditOffcanvas title={t('profile.editPrefs', 'Edit your preferences')} open={open} onCancel={onClose} saving={isLoading} saveDisabled={!draft}
      onSave={() => { if (draft) void save(draft).unwrap().then(onClose); }}>
      {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
      {draft && lookups && <PreferencesForm value={draft} lookups={lookups} onChange={setDraft} />}
    </EditOffcanvas>
  );
}
