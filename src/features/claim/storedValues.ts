import type { FormSectionDto, FormValue } from '@shared';
import type { FormValues } from '../../components/ServerForm';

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
