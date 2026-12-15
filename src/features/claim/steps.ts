import type { ClaimDto, HousingInterest, Language } from '@shared';

/** The wizard's working copy of a claim. Each step saves its own slice to the API. */
export interface ClaimDraft {
  profileConfirmed: boolean;
  programCode: string | null; undecided: boolean;
  housingInterest: HousingInterest | null; accommodationFlag: boolean; llcInterest: boolean;
  typedName: string;
  email: string; mobilePhone: string; smsOptIn: boolean; communicationLanguage: Language;
  acknowledgments: string[]; consents: string[];
}

export const STEP_TITLES = ['Confirm your profile', 'Choose your program', 'Start term and housing', 'Contact and communication', 'Acknowledgments and consent', 'Review and submit'];

export const draftFrom = (c: ClaimDto): ClaimDraft => ({
  profileConfirmed: c.profileConfirmed, programCode: c.programCode, undecided: c.programUndecided, housingInterest: c.housingInterest, accommodationFlag: c.accommodationFlag, llcInterest: c.llcInterest, typedName: c.typedName ?? '',
  email: c.contact.email ?? '', mobilePhone: c.contact.mobilePhone ?? '', smsOptIn: c.contact.smsOptIn, communicationLanguage: c.contact.communicationLanguage ?? 'en',
  acknowledgments: c.acknowledgments.filter(a => a.accepted).map(a => a.code), consents: c.consents.filter(a => a.accepted).map(a => a.code),
});

const digits = (s: string) => s.replace(/\D/g, '');

/** The same rules the API applies, so Continue is only available when the step will save. */
export function stepIsValid(step: number, d: ClaimDraft, c: ClaimDto): boolean {
  switch (step) {
    case 1: return d.profileConfirmed;
    case 2: return d.undecided || !!d.programCode;
    case 3: return !!d.housingInterest;
    case 4: return /^\S+@\S+\.\S+$/.test(d.email) && (!d.smsOptIn || digits(d.mobilePhone).length >= 10);
    case 5: return [...c.acknowledgments, ...c.consents].filter(i => i.isRequired).every(i => d.acknowledgments.includes(i.code) || d.consents.includes(i.code)) && d.typedName.trim().length >= 3;
    default: return true;
  }
}

/** The request body for a step, in the shape the API expects (plan 8.2). */
export function bodyFor(step: number, d: ClaimDraft): { step: 1 | 2 | 3 | 4 | 5; body: object } | null {
  switch (step) {
    case 1: return { step: 1, body: { profileConfirmed: d.profileConfirmed } };
    case 2: return { step: 2, body: { programCode: d.undecided ? null : d.programCode, undecided: d.undecided } };
    case 3: return d.housingInterest ? { step: 3, body: { housingInterest: d.housingInterest, accommodationFlag: d.accommodationFlag, llcInterest: d.llcInterest } } : null;
    case 4: return { step: 4, body: { email: d.email, mobilePhone: d.mobilePhone || null, smsOptIn: d.smsOptIn, communicationLanguage: d.communicationLanguage } };
    case 5: return { step: 5, body: { acceptedAcknowledgmentCodes: d.acknowledgments, grantedConsentCodes: d.consents, typedName: d.typedName } };
    default: return null;
  }
}
