import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClaimFormEvaluationDto, FormSectionDto, FormValue } from '@shared';
import { useEvaluateProfileFormMutation, useProfileFormQuery, useSaveProfileFormMutation } from '../../api';
import { errorText, SectionCard } from '../../components';
import { ServerForm, type FormValues } from '../../components/ServerForm';
import { storedValues } from '../claim/storedValues';

/** Facts from the school record already show above, with their own edit and correction buttons; this form only asks the rest. */
function withoutRecordFacts(sections: FormSectionDto[]): FormSectionDto[] {
  return sections
    .map(s => ({ ...s, questions: s.questions.filter(q => !q.boundField), subSections: withoutRecordFacts(s.subSections) }))
    .filter(s => s.questions.length > 0 || s.subSections.length > 0);
}

/**
 * "More about you": the Student Profile form DHE builds in the console. The server decides what shows, what is required and what is wrong
 * (evaluate, about 300 ms after typing stops); this page only draws the answer and sends the answers when the student saves.
 */
export function ProfileForm() {
  const { t } = useTranslation();
  const form = useProfileFormQuery();
  const [evaluate] = useEvaluateProfileFormMutation();
  const [save, saving] = useSaveProfileFormMutation();
  const [values, setValues] = useState<FormValues>({});
  const [loaded, setLoaded] = useState(false);
  const [evaluation, setEvaluation] = useState<ClaimFormEvaluationDto | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saved, setSaved] = useState(false);

  const sections = useMemo(() => withoutRecordFacts(form.data?.sections ?? []), [form.data]);
  useEffect(() => {
    if (form.data && !loaded) { setValues(storedValues(form.data.sections)); setLoaded(true); }
  }, [form.data, loaded]);

  const serialized = JSON.stringify(values);
  useEffect(() => {
    if (!loaded) return;
    let current = true;
    const id = setTimeout(async () => {
      const result = await evaluate({ values: JSON.parse(serialized) as FormValues }).unwrap().catch(() => null);
      if (current && result) setEvaluation(result);
    }, 300);
    return () => { current = false; clearTimeout(id); };
  }, [serialized, loaded, evaluate]);

  // No form published yet (or the mock is on): the page simply has nothing more to ask.
  if (!form.data || sections.length === 0) return null;

  const submit = async () => {
    setShowErrors(true); setSaved(false);
    const result = await save({ values }).unwrap().catch(() => null);
    if (result) { setSaved(true); setShowErrors(false); }
  };

  return (
    <SectionCard className="mt-4" title={t('profile.moreAboutYou', 'More about you')}>
      <p className="text-secondary">{t('profile.moreHelp', 'A few more questions from DHE. Your answers help colleges support you.')}</p>
      <ServerForm sections={sections} values={values} evaluation={evaluation} showAllErrors={showErrors}
        onChange={(key: string, value: FormValue) => { setSaved(false); setValues(v => ({ ...v, [key]: value })); }} />
      {saving.error && <div className="alert alert-danger" role="alert">{errorText(saving.error, t)}</div>}
      {saved && <div className="alert alert-success" role="status">{t('profile.formSaved', 'Saved. Thank you.')}</div>}
      <button type="button" className="btn btn-primary" disabled={saving.isLoading} onClick={() => void submit()}>
        {saving.isLoading ? t('common.saving', 'Saving…') : t('common.save', 'Save')}
      </button>
    </SectionCard>
  );
}
