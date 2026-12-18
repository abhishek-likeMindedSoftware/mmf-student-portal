import type { ClaimDto, ClaimStepKey, HousingInterest, Language } from '@shared';
import type { FormValues } from '../../components/ServerForm';

/** The wizard's working copy of a claim. Each step saves its own slice to the API. */
export interface ClaimDraft {
  profileConfirmed: boolean;
  /** The programs chosen, in the order the college lists them: one, or more when the college allows it. */
  programCodes: string[]; undecided: boolean;
  housingInterest: HousingInterest | null; accommodationFlag: boolean; llcInterest: boolean;
  typedName: string;
  email: string; mobilePhone: string; smsOptIn: boolean; communicationLanguage: Language;
  acknowledgments: string[]; consents: string[];
  /** The college's own questions: the answers typed so far, whether the server found them complete, and whether the saved answers were loaded yet. */
  college: FormValues; collegeValid: boolean; collegeLoaded: boolean;
}

/** The wizard's steps in order. "Questions from the college" appears only when the college form has something to ask. */
export const stepKeysFor = (c: ClaimDto): ClaimStepKey[] => ['profile', 'program', 'housing', 'contact', ...(c.hasCollegeQuestions ? ['college' as const] : []), 'agreements'];

/** The number the API uses in /steps/{n} for each key (the college step saves through /form). */
export const API_STEP: Record<Exclude<ClaimStepKey, 'college'>, 1 | 2 | 3 | 4 | 5> = { profile: 1, program: 2, housing: 3, contact: 4, agreements: 5 };

/** Which of the six titles (and translations) a key uses; the college step has its own wording. */
export const titleIndex = (key: ClaimStepKey): number => (key === 'college' ? 0 : API_STEP[key]);

export const STEP_TITLES = ['Confirm your profile', 'Choose your program', 'Start term and housing', 'Contact and communication', 'Acknowledgments and consent', 'Review and submit'];

export const draftFrom = (c: ClaimDto): ClaimDraft => ({
  profileConfirmed: c.profileConfirmed, programCodes: c.programCodes, undecided: c.programUndecided, housingInterest: c.housingInterest, accommodationFlag: c.accommodationFlag, llcInterest: c.llcInterest, typedName: c.typedName ?? '',
  email: c.contact.email ?? '', mobilePhone: c.contact.mobilePhone ?? '', smsOptIn: c.contact.smsOptIn, communicationLanguage: c.contact.communicationLanguage ?? 'en',
  acknowledgments: c.acknowledgments.filter(a => a.accepted).map(a => a.code), consents: c.consents.filter(a => a.accepted).map(a => a.code),
  college: {}, collegeValid: false, collegeLoaded: false,
});

/** The chosen programs' names, in order; empty when the student is not sure yet. */
export const programNames = (c: ClaimDto): string[] =>
  c.programUndecided ? [] : c.programCodes.map(code => c.programs.find(p => p.code === code)?.name ?? code);

const digits = (s: string) => s.replace(/\D/g, '');

/** The same rules the API applies, so Continue is only available when the step will save. */
export function stepIsValid(key: ClaimStepKey, d: ClaimDraft, c: ClaimDto): boolean {
  switch (key) {
    case 'profile': return d.profileConfirmed;
    case 'program': return d.undecided || (d.programCodes.length > 0 && (c.allowMultiplePrograms || d.programCodes.length === 1));
    case 'housing': return !!d.housingInterest;
    case 'contact': return /^\S+@\S+\.\S+$/.test(d.email) && (!d.smsOptIn || digits(d.mobilePhone).length >= 10);
    case 'college': return d.collegeValid;
    case 'agreements': return [...c.acknowledgments, ...c.consents].filter(i => i.isRequired).every(i => d.acknowledgments.includes(i.code) || d.consents.includes(i.code)) && d.typedName.trim().length >= 3;
    default: return true;
  }
}

/** The request body for a step, in the shape the API expects (plan 8.2). */
export function bodyFor(key: ClaimStepKey, d: ClaimDraft): { step: 1 | 2 | 3 | 4 | 5; body: object } | null {
  switch (key) {
    case 'profile': return { step: 1, body: { profileConfirmed: d.profileConfirmed } };
    case 'program': return { step: 2, body: d.undecided ? { programCode: null, programCodes: [], undecided: true } : { programCode: d.programCodes[0] ?? null, programCodes: d.programCodes, undecided: false } };
    case 'housing': return d.housingInterest ? { step: 3, body: { housingInterest: d.housingInterest, accommodationFlag: d.accommodationFlag, llcInterest: d.llcInterest } } : null;
    case 'contact': return { step: 4, body: { email: d.email, mobilePhone: d.mobilePhone || null, smsOptIn: d.smsOptIn, communicationLanguage: d.communicationLanguage } };
    case 'agreements': return { step: 5, body: { acceptedAcknowledgmentCodes: d.acknowledgments, grantedConsentCodes: d.consents, typedName: d.typedName } };
    default: return null;
  }
}
