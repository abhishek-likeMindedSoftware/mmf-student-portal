import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClaimDto, ClaimFormEvaluationDto, FormSectionDto, FormValue } from '@shared';
import { useClaimFormQuery, useEvaluateClaimFormMutation } from '../../api';
import { QueryBoundary } from '../../components';
import { ServerForm, type FormValues } from '../../components/ServerForm';
import type { ClaimDraft } from './steps';

/** The answers already saved, by question key, so the step opens with what the student typed before. */
export function storedValues(sections: FormSectionDto[]): FormValues {
  const values: FormValues = {};
  const visit = (s: FormSectionDto) => {
    s.questions.forEach(q => { if (q.value !== undefined && q.value !== null) values[q.valueKey] = q.value as FormValue; });
    s.subSections.forEach(visit);
  };
  sections.forEach(visit);
  return values;
}

interface Props { claim: ClaimDto; draft: ClaimDraft; onChange: (patch: Partial<ClaimDraft>) => void; showErrors: boolean }

/**
 * "Questions from {college}". The form comes from the template the claim started with. Every change asks the server what shows, what is required and
 * what is wrong (about 300 ms after typing stops); this page only draws the answer and reports whether the step is complete.
 */
export function CollegeStep({ claim, draft, onChange, showErrors }: Props) {
  const { t } = useTranslation();
  const form = useClaimFormQuery(claim.claimNumber);
  const [evaluate] = useEvaluateClaimFormMutation();
  const [evaluation, setEvaluation] = useState<ClaimFormEvaluationDto | null>(null);

  useEffect(() => {
    if (form.data && !draft.collegeLoaded) onChange({ college: storedValues(form.data.sections), collegeLoaded: true });
  }, [form.data, draft.collegeLoaded, onChange]);

  const serialized = JSON.stringify(draft.college);
  useEffect(() => {
    if (!draft.collegeLoaded) return;
    let current = true;
    const id = setTimeout(async () => {
      const result = await evaluate({ claimNumber: claim.claimNumber, values: JSON.parse(serialized) as FormValues }).unwrap().catch(() => null);
      if (!current || !result) return;
      setEvaluation(result);
      onChange({ collegeValid: result.errors.length === 0 });
    }, 300);
    return () => { current = false; clearTimeout(id); };
  }, [serialized, draft.collegeLoaded, claim.claimNumber, evaluate, onChange]);

  return (
    <QueryBoundary query={form} lines={4}>
      {f => (
        <>
          <p className="text-secondary">{t('claim.collegeHelp', '{{college}} would like to know a little more about you. Your answers go to the college with your claim.', { college: claim.collegeShortName })}</p>
          <ServerForm sections={f.sections} values={draft.college} evaluation={evaluation} showAllErrors={showErrors}
            onChange={(key, value) => onChange({ college: { ...draft.college, [key]: value } })} />
        </>
      )}
    </QueryBoundary>
  );
}
