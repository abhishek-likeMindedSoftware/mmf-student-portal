import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate, type ClaimFormEvaluationDto, type FormQuestionDto, type FormSectionDto, type FormValue } from '@shared';
import { useEvaluateProfileFormMutation, useProfileFormQuery, useSaveProfileFormMutation } from '../../api';
import { EditOffcanvas, errorText, SectionCard } from '../../components';
import { ServerForm, type FormValues } from '../../components/ServerForm';
import { storedValues } from '../claim/storedValues';

/** Facts from the school record already show above, with their own edit and correction buttons; this form only asks the rest. */
function withoutRecordFacts(sections: FormSectionDto[]): FormSectionDto[] {
  return sections
    .map(s => ({ ...s, questions: s.questions.filter(q => !q.boundField), subSections: withoutRecordFacts(s.subSections) }))
    .filter(s => s.questions.length > 0 || s.subSections.length > 0);
}

/** The section and every sub-section under it, by key. */
function sectionKeys(section: FormSectionDto): string[] {
  return [section.key, ...section.subSections.flatMap(sectionKeys)];
}

/**
 * State of the Student Profile form DHE builds in the console. The server decides what shows, what is required and what is wrong
 * (evaluate, about 300 ms after typing stops); the page draws the answers as cards and saves one card at a time.
 */
export function useProfileForm() {
  const form = useProfileFormQuery();
  const [evaluate] = useEvaluateProfileFormMutation();
  const [saveForm, saving] = useSaveProfileFormMutation();
  const [values, setValues] = useState<FormValues>({});
  const [loaded, setLoaded] = useState(false);
  const [evaluation, setEvaluation] = useState<ClaimFormEvaluationDto | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);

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

  /** The cards (top-level section keys) with an answer the server would not save, such as a required question left empty. */
  const cardsNeedingAnswers = (result: ClaimFormEvaluationDto | null): string[] => {
    if (!result) return [];
    const failing = new Set(result.errors.map(e => e.sectionKey));
    const hidden = new Set(result.hiddenSections);
    return sections.filter(s => !hidden.has(s.key) && sectionKeys(s).some(k => failing.has(k))).map(s => s.key);
  };

  /**
   * Saves the answers: with `sectionKey`, only that card's questions are checked and written, so an empty required answer in
   * another card does not stop it. True when saved (or there is no form); false when the server rejected them (errors then show).
   */
  const save = async (sectionKey?: string): Promise<boolean> => {
    if (sections.length === 0) return true;
    setShowErrors(true);
    const result = await saveForm({ values, sectionKey }).unwrap().catch(() => null);
    if (!result) return false;
    setEvaluation(result);
    setShowErrors(false);
    return true;
  };

  /** Checks the saved answers now (not after the typing delay). The cards that still need answers; null when the check failed. */
  const findUnanswered = async (): Promise<string[] | null> => {
    if (sections.length === 0) return [];
    const result = await evaluate({ values }).unwrap().catch(() => null);
    setCheckFailed(!result);
    if (!result) return null;
    setEvaluation(result);
    return cardsNeedingAnswers(result);
  };

  return {
    isLoading: form.isLoading || (sections.length > 0 && !loaded),
    hasQuestions: sections.length > 0,
    sections, values, evaluation, showErrors, save, findUnanswered, checkFailed,
    needsAnswers: cardsNeedingAnswers(evaluation),
    setValue: (key: string, value: FormValue) => { setValues(v => ({ ...v, [key]: value })); },
    /** Puts back the answers as they were when a card was opened (Cancel), and hides the error messages. */
    restore: (previous: FormValues) => { setValues(previous); setShowErrors(false); },
    revealErrors: () => { setShowErrors(true); },
    isSaving: saving.isLoading,
    saveError: saving.error,
    resetSave: saving.reset,
  };
}

export type ProfileFormState = ReturnType<typeof useProfileForm>;

type Translate = (key: string, fallback: string) => string;

const isEmpty = (value: FormValue | undefined) =>
  value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);

/** The answer as the student reads it; null when there is none. */
function answerText(q: FormQuestionDto, value: FormValue | undefined, calculated: FormValue | undefined, t: Translate): string | null {
  if (q.fieldType === 'Display' || q.fieldType === 'Calculation') {
    const shown = q.displayValue ?? calculated;
    return isEmpty(shown) ? null : String(shown);
  }
  if (isEmpty(value)) return null;
  const label = (code: string) => q.choices?.find(c => c.code === code)?.label ?? code;
  switch (q.fieldType) {
    case 'YesNo':
    case 'Toggle':
      return value === true ? t('common.yes', 'Yes') : value === false ? t('common.no', 'No') : String(value);
    case 'Acknowledgement':
      return value === true ? t('profile.agreed', 'Agreed') : null;
    case 'SingleChoice':
      return label(String(value));
    case 'MultiChoice':
    case 'Ranking':
      return Array.isArray(value) ? value.map(label).join(', ') : label(String(value));
    case 'Date':
      return formatDate(String(value));
    case 'Currency':
      return typeof value === 'number' ? `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}` : String(value);
    case 'File':
      return t('profile.fileAdded', 'File added');
    default:
      return Array.isArray(value) ? value.join(', ') : String(value);
  }
}

interface CardsProps {
  state: ProfileFormState;
  /** The card whose popup is open, by section key; null when none is. */
  editing: string | null;
  onEditingChange: (sectionKey: string | null) => void;
  /** Draw only the card columns, to sit in a grid the page already has (Welcome puts them beside the record cards). */
  inline?: boolean;
}

/**
 * "More about you": each top-level section of the profile template as a card that lists the student's answers, like the record
 * cards above it. Edit opens the section's questions in a popup; a required question left empty is marked on the card.
 */
export function ProfileFormCards({ state, editing, onEditingChange, inline }: CardsProps) {
  const { t } = useTranslation();
  const hiddenSections = new Set(state.evaluation?.hiddenSections ?? []);
  const hiddenQuestions = new Set(state.evaluation?.hiddenQuestions ?? []);
  const required = state.evaluation ? new Set(state.evaluation.requiredQuestions) : null;
  const needsAnswers = new Set(state.needsAnswers);
  const shown = state.sections.filter(s => !hiddenSections.has(s.key));
  const open = shown.find(s => s.key === editing) ?? null;

  const renderAnswers = (section: FormSectionDto, depth = 0): React.ReactNode => {
    if (hiddenSections.has(section.key)) return null;
    const questions = section.questions.filter(q => !hiddenQuestions.has(q.valueKey) && q.fieldType !== 'Hidden' && q.fieldType !== 'Content');
    return (
      <div key={section.key} className={depth ? 'mt-2' : undefined}>
        {depth > 0 && section.title && <h3 className="h6 fw-semibold mt-2">{section.title}</h3>}
        <dl className="mb-0">
          {questions.map(q => {
            const isRequired = required ? required.has(q.valueKey) : q.isRequired;
            const text = answerText(q, state.values[q.valueKey], state.evaluation?.calculated[q.valueKey], t);
            return (
              <div className="mb-3" key={q.key}>
                <dt className="small text-secondary fw-normal">{q.label}{isRequired && <span className="text-danger" aria-hidden="true"> *</span>}</dt>
                <dd className="mb-0">
                  {text !== null ? <span className="fw-semibold">{text}</span>
                    : isRequired ? <span className="text-danger"><i className="bi bi-exclamation-circle me-1" aria-hidden="true" />{t('profile.requiredMissing', 'Required. Not answered yet.')}</span>
                      : <span className="text-secondary">{t('profile.notAnswered', 'Not answered')}</span>}
                </dd>
              </div>
            );
          })}
        </dl>
        {section.subSections.map(s => renderAnswers(s, depth + 1))}
      </div>
    );
  };

  if (shown.length === 0) return null;
  const cards = shown.map(s => {
    const title = s.title || t('profile.moreAboutYou', 'More about you');
    return (
      <div className="col-lg-6" key={s.key}>
        <SectionCard title={title} description={s.description ?? undefined}
          headerActions={
            <button type="button" className="btn btn-sm btn-outline-primary" aria-label={t('profile.editSection', 'Edit {{section}}', { section: title })}
              onClick={() => onEditingChange(s.key)}>
              {t('common.edit', 'Edit')}
            </button>
          }>
          {needsAnswers.has(s.key) && (
            <div className="alert alert-warning py-2 small d-flex align-items-center gap-2" role="status">
              <i className="bi bi-exclamation-triangle" aria-hidden="true" />
              <span>{t('profile.cardNeedsAnswers', 'Some required questions are not answered yet. Select Edit to answer them.')}</span>
            </div>
          )}
          {renderAnswers(s)}
        </SectionCard>
      </div>
    );
  });

  return (
    <>
      {inline ? cards : <div className="row g-3">{cards}</div>}
      {/* Mounted per card, so it keeps the answers as they were when that card opened. */}
      {open && <ProfileSectionPopup key={open.key} state={state} section={open} onClose={() => onEditingChange(null)} />}
    </>
  );
}

/**
 * The questions of one card in the edit popup. Cancel puts the answers back as they were; Save checks and saves this card only,
 * and stays open with the errors shown when a required question is still empty.
 */
function ProfileSectionPopup({ state, section, onClose }: { state: ProfileFormState; section: FormSectionDto; onClose: () => void }) {
  const { t } = useTranslation();
  // The answers when the popup opened, so Cancel can put them back.
  const [opened] = useState(state.values);

  // A failed save's message is cleared on Cancel, so the next popup opens without it.
  const cancel = () => {
    state.restore(opened);
    state.resetSave();
    onClose();
  };
  const save = async () => {
    if (await state.save(section.key)) onClose();
  };

  return (
    <EditOffcanvas title={section.title || t('profile.moreAboutYou', 'More about you')} open onSave={() => void save()} onCancel={cancel} saving={state.isSaving}>
      <div aria-live="polite">
        {state.saveError && <div className="alert alert-danger" role="alert">{errorText(state.saveError, t)}</div>}
      </div>
      {section.description && <p className="text-secondary">{section.description}</p>}
      <ServerForm sections={[{ ...section, title: '', description: null }]} values={state.values} evaluation={state.evaluation}
        showAllErrors={state.showErrors} onChange={state.setValue} />
    </EditOffcanvas>
  );
}

/** "More about you" on the My Profile page: the template's sections as cards, each edited in its own popup. */
export function ProfileForm() {
  const { t } = useTranslation();
  const state = useProfileForm();
  const [editing, setEditing] = useState<string | null>(null);

  // No form published yet: the page simply has nothing more to ask.
  if (!state.hasQuestions) return null;

  return (
    <div className="mt-4">
      <h2 className="h5 fw-semibold">{t('profile.moreAboutYou', 'More about you')}</h2>
      <p className="text-secondary">{t('profile.moreHelp', 'A few more questions from DHE. Your answers help colleges support you.')}</p>
      <ProfileFormCards state={state} editing={editing} onEditingChange={setEditing} />
    </div>
  );
}
