import { Select } from '@shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClaimDto, HousingInterest, Language } from '@shared';
import { useProfileQuery } from '../../api';
import { LANGUAGES } from '../../app/languages';
import { FormField, Markdown, QueryBoundary } from '../../components';
import { ProfileFields, ProfileFormCards, useProfileForm } from '../profile';
import type { ClaimDraft } from './steps';

interface Props { claim: ClaimDto; draft: ClaimDraft; onChange: (patch: Partial<ClaimDraft>) => void; /** Field messages from the API (`VALIDATION_FAILED`), keyed by field name. */ fieldErrors?: Record<string, string[]> }

/** The first API message for a field; the API may send the key in either case. */
const fieldError = (errors: Props['fieldErrors'], field: string) =>
  Object.entries(errors ?? {}).find(([k]) => k.toLowerCase() === field.toLowerCase())?.[1]?.[0];

/**
 * Step 1: the record cards and DHE's profile question cards in one grid. The student can confirm the profile only once every
 * required profile question is answered; until then the checkbox is off and says which card needs answers.
 */
export function Step1Profile({ draft, onChange }: Props) {
  const { t } = useTranslation();
  const q = useProfileQuery();
  const form = useProfileForm();
  const [editing, setEditing] = useState<string | null>(null);
  const missing = form.sections.filter(s => form.needsAnswers.includes(s.key)).map(s => s.title || t('profile.moreAboutYou', 'More about you'));
  const blocked = missing.length > 0;

  // A required answer left empty (outside the popup, where the student may be typing) takes the confirmation back.
  useEffect(() => {
    if (blocked && editing === null && draft.profileConfirmed) onChange({ profileConfirmed: false });
  }, [blocked, editing, draft.profileConfirmed, onChange]);

  return (
    <>
      <p className="text-secondary">{t('claim.s1Help', 'Check that your details are right. School record fields cannot be edited here, but you can ask for a correction.')}</p>
      <QueryBoundary query={q} lines={5}>
        {p => (
          <ProfileFields profile={p} sections={['Identity', 'School', 'Contact']}>
            {form.hasQuestions && <ProfileFormCards state={form} editing={editing} onEditingChange={setEditing} inline />}
          </ProfileFields>
        )}
      </QueryBoundary>
      <div className="form-check mt-4">
        <input className="form-check-input" type="checkbox" id="confirm-profile" checked={draft.profileConfirmed} disabled={blocked || form.isLoading}
          aria-describedby={blocked ? 'confirm-profile-hint' : undefined} onChange={e => onChange({ profileConfirmed: e.target.checked })} />
        <label className="form-check-label fw-semibold" htmlFor="confirm-profile">{t('claim.s1Confirm', 'My profile is correct')}</label>
      </div>
      <div aria-live="polite">
        {blocked && (
          <div id="confirm-profile-hint" className="small text-danger mt-1">
            {t('claim.s1AnswerFirst', 'Answer the required questions in "{{sections}}" first. Select Edit on that card.', { sections: missing.join('", "') })}
          </div>
        )}
      </div>
    </>
  );
}

export function Step2Program({ claim, draft, onChange }: Props) {
  const { t } = useTranslation();
  const many = claim.allowMultiplePrograms;
  const chosen = (code: string) => !draft.undecided && draft.programCodes.includes(code);
  // Kept in the order the college lists its programs, so the first choice is stable.
  const toggle = (code: string) => {
    const next = chosen(code) ? draft.programCodes.filter(c => c !== code) : [...draft.programCodes, code];
    onChange({ programCodes: claim.programs.map(p => p.code).filter(c => next.includes(c)), undecided: false });
  };
  return (
    <fieldset aria-describedby={many ? 'prog-many-help' : undefined}>
      <legend className="fs-6 fw-semibold">{many ? t('claim.s2LegendMany', 'Which programs are you interested in?') : t('claim.s2Legend', 'Which program do you want to start in?')}</legend>
      {many && <p id="prog-many-help" className="small text-secondary">{t('claim.s2ManyHelp', '{{college}} lets you choose more than one program. Choose every program you want the college to consider.', { college: claim.collegeShortName })}</p>}
      <div className="d-grid gap-2">
        {claim.programs.map(p => (
          <label key={p.code} htmlFor={`prog-${p.code}`} className={`card card-body flex-row gap-3 align-items-center ${chosen(p.code) ? 'border-primary border-2' : ''}`}>
            <input id={`prog-${p.code}`} className="form-check-input mt-0" type={many ? 'checkbox' : 'radio'} name="program" checked={chosen(p.code)}
              onChange={() => (many ? toggle(p.code) : onChange({ programCodes: [p.code], undecided: false }))} />
            <span><span className="fw-semibold d-block">{p.name}</span><span className="small text-secondary">{p.credential} · {p.interestArea}</span></span>
          </label>
        ))}
        <label htmlFor="prog-undecided" className={`card card-body flex-row gap-3 align-items-center ${draft.undecided ? 'border-primary border-2' : ''}`}>
          <input id="prog-undecided" className="form-check-input mt-0" type={many ? 'checkbox' : 'radio'} name="program" checked={draft.undecided}
            onChange={() => onChange(draft.undecided && many ? { undecided: false } : { undecided: true, programCodes: [] })} />
          <span><span className="fw-semibold d-block">{t('claim.undecided', 'I am not sure yet')}</span><span className="small text-secondary">{t('claim.undecidedHelp', 'You can choose with an advisor later.')}</span></span>
        </label>
      </div>
      {!many && draft.programCodes.length > 1 && (
        <div className="alert alert-warning mt-3 mb-0" role="alert">{t('claim.oneProgramOnly', '{{college}} now accepts one program. Choose one.', { college: claim.collegeShortName })}</div>
      )}
    </fieldset>
  );
}

export function Step3Housing({ claim, draft, onChange }: Props) {
  const { t } = useTranslation();
  const options: { code: HousingInterest; label: string; hide?: boolean }[] = [
    { code: 'OnCampus', label: t('housing.OnCampus', 'Live on campus'), hide: !claim.housingAllowed },
    { code: 'Commute', label: t('housing.Commute', 'Commute from home') }, { code: 'Undecided', label: t('housing.Undecided', 'Not sure yet') },
  ];
  return (
    <>
      <dl className="mb-4"><dt className="small text-secondary fw-normal">{t('claim.term', 'Start term')}</dt><dd className="fw-semibold">{claim.term.name}</dd></dl>
      <fieldset>
        <legend className="fs-6 fw-semibold">{t('claim.s3Legend', 'Housing')}</legend>
        {!claim.housingAllowed && <p className="small text-secondary">{t('claim.noHousing', 'This college does not offer on-campus housing.')}</p>}
        {options.filter(o => !o.hide).map(o => (
          <div className="form-check" key={o.code}><input className="form-check-input" type="radio" name="housing" id={`h-${o.code}`} checked={draft.housingInterest === o.code} onChange={() => onChange({ housingInterest: o.code })} /><label className="form-check-label" htmlFor={`h-${o.code}`}>{o.label}</label></div>
        ))}
      </fieldset>
      {draft.housingInterest === 'OnCampus' && (
        <div className="mt-3 d-grid gap-2">
          <div className="form-check"><input className="form-check-input" type="checkbox" id="h-acc" checked={draft.accommodationFlag} onChange={e => onChange({ accommodationFlag: e.target.checked })} /><label className="form-check-label" htmlFor="h-acc">{t('claim.accommodation', 'I may need a housing accommodation')}<span className="d-block small text-secondary">{t('claim.accommodationHelp', 'The college’s accessibility office will contact you. Do not share details here.')}</span></label></div>
          <div className="form-check"><input className="form-check-input" type="checkbox" id="h-llc" checked={draft.llcInterest} onChange={e => onChange({ llcInterest: e.target.checked })} /><label className="form-check-label" htmlFor="h-llc">{t('claim.llc', 'Send me information about living-learning communities')}</label></div>
        </div>
      )}
    </>
  );
}

export function Step4Contact({ draft, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <>
      <FormField label={t('auth.email', 'Email address')} required><input className="form-control" type="email" value={draft.email} onChange={e => onChange({ email: e.target.value })} /></FormField>
      <FormField label={t('profile.mobile', 'Mobile phone')}><input className="form-control" type="tel" value={draft.mobilePhone} onChange={e => onChange({ mobilePhone: e.target.value })} /></FormField>
      <div className="form-check mb-3"><input className="form-check-input" type="checkbox" id="sms-opt" checked={draft.smsOptIn} onChange={e => onChange({ smsOptIn: e.target.checked })} /><label className="form-check-label" htmlFor="sms-opt">{t('claim.smsOpt', 'The college may text me')}</label></div>
      {draft.smsOptIn && draft.mobilePhone.replace(/\D/g, '').length < 10 && <div className="text-danger small mb-3" role="alert">{t('errors.NOTIFY_SMS_NEEDS_MOBILE', 'Enter a mobile number to get text messages.')}</div>}
      <FormField label={t('claim.commLang', 'Language for messages')}>
        <Select className="form-select" value={draft.communicationLanguage} onChange={e => onChange({ communicationLanguage: e.target.value as Language })}>{LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}</Select>
      </FormField>
    </>
  );
}

export function Step5Consent({ claim, draft, onChange, fieldErrors }: Props) {
  const { t } = useTranslation();
  const toggle = (list: 'acknowledgments' | 'consents', code: string) => onChange({ [list]: draft[list].includes(code) ? draft[list].filter(c => c !== code) : [...draft[list], code] });
  const item = (list: 'acknowledgments' | 'consents', i: ClaimDto['acknowledgments'][number]) => (
    <div className="form-check mb-3" key={i.code}>
      <input className="form-check-input" type="checkbox" id={`c-${i.code}`} checked={draft[list].includes(i.code)} onChange={() => toggle(list, i.code)} />
      <label className="form-check-label" htmlFor={`c-${i.code}`}><Markdown text={i.text} />{i.isRequired && <span className="visually-hidden"> ({t('common.required', 'required')})</span>}</label>
    </div>
  );
  return (
    <>
      <h3 className="fs-6 fw-semibold">{t('claim.acks', 'Please read and agree')}</h3>
      {claim.acknowledgments.map(i => item('acknowledgments', i))}
      <h3 className="fs-6 fw-semibold mt-4">{t('claim.consent', 'Your consent')}</h3>
      {claim.consents.map(i => item('consents', i))}
      <h3 className="fs-6 fw-semibold mt-4">{t('claim.sign', 'Sign with your name')}</h3>
      <FormField label={t('claim.typedName', 'Type your full legal name')} required error={fieldError(fieldErrors, 'typedName')}>
        <input className="form-control" autoComplete="name" value={draft.typedName} onChange={e => onChange({ typedName: e.target.value })} />
      </FormField>
      <p className="small text-secondary">{t('claim.signDate', 'Date')}: <time dateTime={new Date().toISOString()}>{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</time></p>
      {claim.requiresGuardianConsent && <div className="alert alert-info"><i className="bi bi-people me-2" aria-hidden="true" />{t('claim.guardianNeeded', 'You are under 18, so a parent or guardian must also give consent before you submit. You can ask them from Family Access.')}</div>}
    </>
  );
}
