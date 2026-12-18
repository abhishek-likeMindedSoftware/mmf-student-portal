import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DateInput, type ClaimFormEvaluationDto, type FormQuestionDto, type FormSectionDto, type FormValue } from '@shared';

export type FormValues = Record<string, FormValue>;

interface Props {
  sections: FormSectionDto[];
  values: FormValues;
  /** What the server said for these answers. Null before the first answer from the server: then nothing is hidden and the form's own "required" flags show. */
  evaluation: ClaimFormEvaluationDto | null;
  onChange: (valueKey: string, value: FormValue) => void;
  readOnly?: boolean;
  /** Show every error now (after Continue was pressed). Otherwise an error shows once the student has left that question. */
  showAllErrors?: boolean;
}

const NUMBER_TYPES = new Set(['Number', 'Decimal', 'Currency', 'Year']);
const TEXT_TYPES: Record<string, string> = { ShortText: 'text', Email: 'email', Phone: 'tel' };

/**
 * Draws a form the server built. It has no rules of its own: which questions show, which are required and which answers are wrong all come from the
 * server (evaluate), so a college's rules change without a portal release and the portal can never disagree with the API.
 */
export function ServerForm({ sections, values, evaluation, onChange, readOnly, showAllErrors }: Props) {
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const hiddenSections = new Set(evaluation?.hiddenSections ?? []);
  const hiddenQuestions = new Set(evaluation?.hiddenQuestions ?? []);
  const required = evaluation ? new Set(evaluation.requiredQuestions) : null;
  const errors = new Map<string, string[]>();
  evaluation?.errors.forEach(e => errors.set(e.questionKey, e.codes));
  const touch = (key: string) => setTouched(s => (s.has(key) ? s : new Set(s).add(key)));

  const renderSection = (section: FormSectionDto, depth = 0): React.ReactNode => {
    if (hiddenSections.has(section.key)) return null;
    const questions = section.questions.filter(q => !hiddenQuestions.has(q.valueKey) && q.fieldType !== 'Hidden');
    return (
      <section key={section.key} className={depth ? 'ms-3 mt-3' : 'mb-4'}>
        {section.title && <h3 className={depth ? 'fs-6 fw-semibold' : 'fs-5 fw-semibold'}>{section.title}</h3>}
        {section.description && <p className="text-secondary">{section.description}</p>}
        {questions.map(q => (
          <Question key={q.key} question={q} value={values[q.valueKey]} readOnly={readOnly}
            required={required ? required.has(q.valueKey) : q.isRequired}
            errorCodes={showAllErrors || touched.has(q.valueKey) ? errors.get(q.valueKey) : undefined}
            onChange={v => onChange(q.valueKey, v)} onBlur={() => touch(q.valueKey)} />
        ))}
        {section.subSections.map(s => renderSection(s, depth + 1))}
      </section>
    );
  };

  return <>{sections.map(s => renderSection(s))}</>;
}

interface QuestionProps { question: FormQuestionDto; value: FormValue | undefined; required: boolean; errorCodes?: string[]; readOnly?: boolean; onChange: (v: FormValue) => void; onBlur: () => void }

function Question({ question: q, value, required, errorCodes, readOnly, onChange, onBlur }: QuestionProps) {
  const { t } = useTranslation();
  const id = useId(); const hintId = `${id}-hint`; const errId = `${id}-err`;
  const message = errorCodes?.length ? errorText(errorCodes[0], q, t) : null;
  const describedBy = [q.helpText ? hintId : '', message ? errId : ''].filter(Boolean).join(' ') || undefined;
  const a11y = { 'aria-describedby': describedBy, 'aria-invalid': message ? true : undefined, 'aria-required': required || undefined };
  const cls = `form-control ${message ? 'is-invalid' : ''}`;
  const text = typeof value === 'string' ? value : value == null ? '' : String(value);

  if (q.fieldType === 'Content') return <p className="text-secondary">{q.label}</p>;
  if (q.fieldType === 'Display' || q.fieldType === 'Calculation') {
    return <dl className="mb-3"><dt className="small text-secondary fw-normal">{q.label}</dt><dd className="fw-semibold mb-0">{q.displayValue ?? text ?? '—'}</dd></dl>;
  }

  const label = <>{q.label}{required && <span className="text-danger" aria-hidden="true"> *</span>}</>;
  let control: React.ReactNode;
  switch (q.fieldType) {
    case 'LongText':
      control = <textarea id={id} className={cls} rows={4} maxLength={q.config.maxLength ?? undefined} value={text} disabled={readOnly} placeholder={q.placeholder ?? undefined} onChange={e => onChange(e.target.value)} onBlur={onBlur} {...a11y} />;
      break;
    case 'YesNo':
    case 'Toggle':
      control = (
        <div role="radiogroup" aria-labelledby={`${id}-label`} {...a11y}>
          {[true, false].map(v => (
            <div className="form-check form-check-inline" key={String(v)}>
              <input className="form-check-input" type="radio" name={id} id={`${id}-${v}`} checked={value === v} disabled={readOnly} onChange={() => { onChange(v); onBlur(); }} />
              <label className="form-check-label" htmlFor={`${id}-${v}`}>{v ? t('common.yes', 'Yes') : t('common.no', 'No')}</label>
            </div>
          ))}
        </div>
      );
      break;
    case 'SingleChoice':
      control = (q.choices?.length ?? 0) > 6
        ? <select id={id} className={`form-select ${message ? 'is-invalid' : ''}`} value={text} disabled={readOnly} onChange={e => onChange(e.target.value || null)} onBlur={onBlur} {...a11y}>
            <option value="">{t('common.choose', 'Choose')}</option>{q.choices?.map(c => <option key={c.code} value={c.code}>{c.label}</option>)}
          </select>
        : <div role="radiogroup" aria-labelledby={`${id}-label`} {...a11y}>{q.choices?.map(c => (
            <div className="form-check" key={c.code}>
              <input className="form-check-input" type="radio" name={id} id={`${id}-${c.code}`} checked={value === c.code} disabled={readOnly} onChange={() => { onChange(c.code); onBlur(); }} />
              <label className="form-check-label" htmlFor={`${id}-${c.code}`}>{c.label}</label>
            </div>))}</div>;
      break;
    case 'MultiChoice': {
      const chosen = Array.isArray(value) ? value : [];
      control = (
        <div role="group" aria-labelledby={`${id}-label`} {...a11y}>{q.choices?.map(c => (
          <div className="form-check" key={c.code}>
            <input className="form-check-input" type="checkbox" id={`${id}-${c.code}`} checked={chosen.includes(c.code)} disabled={readOnly}
              onChange={e => { onChange(e.target.checked ? [...chosen, c.code] : chosen.filter(x => x !== c.code)); onBlur(); }} />
            <label className="form-check-label" htmlFor={`${id}-${c.code}`}>{c.label}</label>
          </div>))}</div>
      );
      break;
    }
    case 'Acknowledgement':
      control = (
        <div className="form-check">
          <input className="form-check-input" type="checkbox" id={id} checked={value === true} disabled={readOnly} onChange={e => { onChange(e.target.checked); onBlur(); }} {...a11y} />
          <label className="form-check-label fw-semibold" htmlFor={id}>{label}</label>
        </div>
      );
      break;
    case 'Date':
      control = <DateInput id={id} className={message ? 'is-invalid' : ''} value={text} disabled={readOnly} pickerLabel={t('common.chooseDate', 'Choose a date')}
        onChange={v => onChange(v === '' ? null : v)} onBlur={onBlur} {...a11y} />;
      break;
    default: {
      const numeric = NUMBER_TYPES.has(q.fieldType);
      control = (
        <input id={id} className={cls} type={numeric ? 'number' : TEXT_TYPES[q.fieldType] ?? 'text'} inputMode={numeric ? 'decimal' : undefined}
          maxLength={numeric ? undefined : q.config.maxLength ?? undefined} value={text} disabled={readOnly} placeholder={q.placeholder ?? undefined}
          onChange={e => onChange(numeric ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value)} onBlur={onBlur} {...a11y} />
      );
    }
  }

  return (
    <div className="mb-3">
      {q.fieldType !== 'Acknowledgement' && <label id={`${id}-label`} htmlFor={q.fieldType === 'YesNo' || q.fieldType === 'Toggle' || q.fieldType === 'MultiChoice' ? undefined : id} className="form-label fw-semibold d-block">{label}</label>}
      {control}
      {q.helpText && <div id={hintId} className="form-text">{q.helpText}</div>}
      {message && <div id={errId} className="text-danger small mt-1" role="alert">{message}</div>}
    </div>
  );
}

/** Plain-language text for the codes the server returns (code lists live with the server; unknown codes get a general message). */
function errorText(code: string, q: FormQuestionDto, t: (k: string, d: string) => string): string {
  const key = code.toLowerCase();
  if (key.includes('required') || key.includes('mustbechecked')) return t('form.required', 'Answer this question to continue.');
  if (key.includes('email')) return t('form.email', 'Enter a valid email address.');
  if (key.includes('phone')) return t('form.phone', 'Enter a valid phone number.');
  if (key.includes('toolong') || key.includes('max')) return t('form.tooLong', 'This answer is too long.');
  if (key.includes('date')) return t('form.date', 'Enter a valid date.');
  if (key.includes('choice')) return t('form.choice', 'Choose one of the options shown.');
  return t('form.invalid', 'Check this answer: {{label}}').replace('{{label}}', q.label);
}
