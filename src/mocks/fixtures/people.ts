import type { GuardianRec, StudentRec, UserRec } from '../db.types';
import { DEMO_PASSWORD } from '../config';

/** The five demo personas (plan 10.2). All data is invented. */
export const users: UserRec[] = [
  { id: 'usr-maya', email: 'maya.santos@example.org', password: DEMO_PASSWORD, displayName: 'Maya Santos', roles: ['Student'], studentId: 'stu-maya', emailVerified: true, persona: 'maya' },
  { id: 'usr-jordan', email: 'jordan.pierre@example.org', password: DEMO_PASSWORD, displayName: 'Jordan Pierre', roles: ['Student'], emailVerified: true, persona: 'jordan' },
  { id: 'usr-lin', email: 'lin.chen@example.org', password: DEMO_PASSWORD, displayName: 'Lin Chen', roles: ['Student'], studentId: 'stu-lin', emailVerified: true, persona: 'lin' },
  { id: 'usr-ana', email: 'ana.santos@example.org', password: DEMO_PASSWORD, displayName: 'Ana Santos', roles: ['Guardian'], guardianId: 'gdn-ana', emailVerified: true, persona: 'ana' },
];

export const guardians: GuardianRec[] = [
  { id: 'gdn-ana', userId: 'usr-ana', firstName: 'Ana', lastName: 'Santos', email: 'ana.santos@example.org' },
];

const base = {
  middleName: null, suffix: null, graduationYear: 2027, smsOptIn: false, preferredLanguage: 'en' as const, failedSets: 0,
};

export const students = (): StudentRec[] => [
  {
    ...base, id: 'stu-maya', sasid: '1012345678', firstName: 'Maya', lastName: 'Santos', preferredName: 'Maya', dateOfBirth: '2009-06-02',
    highSchool: 'Lawrence High School', city: 'Lawrence', address: { line1: '12 Example St', line2: null, city: 'Lawrence', state: 'MA', postalCode: '01841' },
    email: 'maya.santos@example.org', mobilePhone: '+19785550142', linkStatus: 'LinkedByVerification', linkedUserId: 'usr-maya',
    onboarding: { step: 3, completed: true, skipped: false }, priorities: ['Cost', 'Housing'], interestAreaCodes: ['Sciences'], regionCodes: ['Boston', 'Northeast'], housingInterest: 'OnCampus',
    identityAnswers: { HIGH_SCHOOL: 'Lawrence High School', MIDDLE_SCHOOL: 'Arlington Middle School', GRAD_YEAR: '2027', STREET_NUMBER: '12', PHONE_LAST4: '0142' },
  },
  {
    ...base, id: 'stu-jordan', sasid: '1023456789', firstName: 'Jordan', lastName: 'Pierre', preferredName: null, dateOfBirth: '2008-11-14',
    highSchool: 'Brockton High School', city: 'Brockton', address: { line1: '45 Sample Ave', line2: null, city: 'Brockton', state: 'MA', postalCode: '02301' },
    email: 'jordan.pierre@example.org', mobilePhone: '+15085550176', linkStatus: 'NotLinked', linkedUserId: null,
    onboarding: { step: 0, completed: false, skipped: false }, priorities: [], interestAreaCodes: [], regionCodes: [], housingInterest: null,
    identityAnswers: { HIGH_SCHOOL: 'Brockton High School', MIDDLE_SCHOOL: 'Davis Middle School', GRAD_YEAR: '2027', STREET_NUMBER: '45', PHONE_LAST4: '0176' },
  },
  {
    ...base, id: 'stu-lin', sasid: '1034567890', firstName: 'Lin', lastName: 'Chen', preferredName: null, dateOfBirth: '2009-02-20',
    highSchool: 'North Quincy High School', city: 'Quincy', address: { line1: '14 Hancock St', line2: null, city: 'Quincy', state: 'MA', postalCode: '02171' },
    email: 'lin.chen@example.org', mobilePhone: '+16175550133', preferredLanguage: 'zh', linkStatus: 'Locked', linkedUserId: 'usr-lin', failedSets: 3,
    onboarding: { step: 0, completed: false, skipped: false }, priorities: [], interestAreaCodes: [], regionCodes: [], housingInterest: null,
    identityAnswers: { HIGH_SCHOOL: 'North Quincy High School', MIDDLE_SCHOOL: 'Atlantic Middle School', GRAD_YEAR: '2027', STREET_NUMBER: '14', PHONE_LAST4: '0133' },
  },
];

/**
 * The knowledge questions from the client's questionnaire workbook (section S01). Date of birth is asked on the find screen, so five remain.
 * Wrong choices are invented. The right answer is added from the student's record.
 */
export const identityDistractors = {
  HIGH_SCHOOL: ['Brockton High School', 'North Quincy High School', 'New Bedford High School', 'Lowell High School', 'Lawrence High School'],
  MIDDLE_SCHOOL: ['Arlington Middle School', 'Davis Middle School', 'Atlantic Middle School', 'Kennedy Middle School', 'Lincoln Middle School'],
  GRAD_YEAR: ['2025', '2026', '2027', '2028'],
  STREET_NUMBER: ['12', '14', '45', '208', '77'],
  PHONE_LAST4: ['0142', '0176', '0133', '0199', '0158'],
};

export const identityPrompts = {
  HIGH_SCHOOL: 'Which high school do you attend?',
  MIDDLE_SCHOOL: 'Which middle school did you attend?',
  GRAD_YEAR: 'What year will you graduate from high school?',
  STREET_NUMBER: 'What is the house number of your home address?',
  PHONE_LAST4: 'What are the last 4 digits of the phone number on your school record?',
};
