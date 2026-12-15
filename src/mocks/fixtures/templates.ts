/** Acknowledgment, consent and email templates (plan 10.6). `{institution}` and `{term}` are merged per claim. */
export interface TemplateFixture {
  code: string;
  version: number;
  text: string;
  isRequired: boolean;
}

/** The five acknowledgments from the client's questionnaire workbook (C04-01 to C04-05). Wording and count are DHE configuration. */
export const acknowledgments: TemplateFixture[] = [
  { code: 'GRADUATE', version: 1, text: 'I plan to graduate from high school in {graduation_year}.', isRequired: true },
  { code: 'ENROLL_INTENT', version: 4, text: 'I understand that claiming my spot is a statement of intent to enroll, not a contract.', isRequired: true },
  { code: 'FINANCIAL_AID', version: 1, text: 'I understand my financial aid is not final until I complete the FAFSA or MASFA and the college reviews it.', isRequired: true },
  { code: 'ONE_CLAIM', version: 2, text: 'I understand I can claim one spot at a time.', isRequired: true },
  { code: 'NEXT_STEPS', version: 1, text: 'I will follow {institution}’s next steps, such as orientation and any deposit the college requires.', isRequired: true },
];

export const studentConsent: TemplateFixture = {
  code: 'SHARE_WITH_INSTITUTION',
  version: 2,
  text: 'I agree that DHE may send the information above to {institution} to process my claim.',
  isRequired: true,
};

export const guardianConsent: TemplateFixture = {
  code: 'GUARDIAN_CONSENT',
  version: 1,
  text: 'I am the parent or guardian of {student}. I agree to {student} sharing their information with {institution} and claiming a spot for {term}.',
  isRequired: true,
};

export const confirmationEmail = {
  subject: 'You claimed your spot at {institution} ({claim})',
  html: '<p>Hi {name},</p><p>You claimed your spot at <strong>{institution}</strong> for {term}. Your claim number is <strong>{claim}</strong>.</p><p>Program: {program}.</p><p>You can change your selection until {deadline}.</p><p>MyMassFuture</p>',
};
