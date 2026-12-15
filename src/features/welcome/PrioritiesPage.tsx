import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { PreferencesDto } from '@shared';
import { useCompleteOnboardingMutation, useLookupsQuery, usePreferencesQuery, useSavePreferencesMutation } from '../../api';
import { errorText, PageHeader, QueryBoundary, SectionCard } from '../../components';
import { PreferencesForm } from '../profile/PreferencesForm';

export function PrioritiesPage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const lookups = useLookupsQuery();
  const prefs = usePreferencesQuery();
  const [save, saveState] = useSavePreferencesMutation();
  const [complete, completeState] = useCompleteOnboardingMutation();
  const [draft, setDraft] = useState<PreferencesDto | null>(null);
  useEffect(() => { if (prefs.data && !draft) setDraft(prefs.data); }, [prefs.data, draft]);

  const finish = async () => { if (draft) await save(draft).unwrap(); await complete().unwrap(); nav('/portal', { replace: true }); };
  return (
    <>
      <PageHeader title={t('welcome.prioTitle', 'What matters to you?')} subtitle={t('welcome.prioHelp', 'Both parts are optional. You can change them any time in your profile.')} />
      <QueryBoundary query={lookups}>
        {l => (
          <SectionCard>
            {(saveState.error || completeState.error) && <div className="alert alert-danger" role="alert">{errorText(saveState.error ?? completeState.error, t)}</div>}
            {draft && <PreferencesForm value={draft} lookups={l} onChange={setDraft} />}
            <div className="mt-4 d-flex justify-content-between">
              <button type="button" className="btn btn-outline-secondary" onClick={() => nav('/portal/welcome/profile')}>{t('common.back', 'Back')}</button>
              <button type="button" className="btn btn-primary" disabled={saveState.isLoading || completeState.isLoading} onClick={() => void finish()}>{t('welcome.finish', 'Finish')}</button>
            </div>
          </SectionCard>
        )}
      </QueryBoundary>
    </>
  );
}
