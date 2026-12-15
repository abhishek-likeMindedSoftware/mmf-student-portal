import type { AddressChangeRequest, CorrectionRequest, PreferencesDto, ProfileDto, ProfileFieldDto, UpdateContactRequest } from '@shared';
import { newId, nowIso } from '../ids';
import { mutate } from '../db';
import type { MockDb, StudentRec } from '../db.types';
import { lookups } from '../fixtures/lookups';
import { validEmail } from './validation';
import { fail, GET, POST, PUT } from './kit';

const LANGS = ['en', 'es', 'zh', 'ar', 'ru'];
const dobLong = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' });
const phoneDisplay = (p: string | null) => (p ? p.replace(/^\+1(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3') : null);
const label = (list: { code: string; label: string }[], code: string) => list.find(i => i.code === code)?.label ?? code;

export function buildProfile(db: MockDb, s: StudentRec): ProfileDto {
  const pending = (field: string): ProfileFieldDto['pendingCorrection'] => {
    const c = db.corrections.find(x => x.studentId === s.id && x.fieldName === field);
    return c ? { requestedValue: c.requestedValue, submittedAt: c.submittedAt, status: c.status } : null;
  };
  const f = (fieldName: string, labelText: string, value: string | null, o: Partial<ProfileFieldDto> & { source: string }): ProfileFieldDto => ({
    fieldName, label: labelText, value, displayValue: o.displayValue ?? value, sourceLabel: o.source, editable: o.editable ?? false,
    requiresReview: o.requiresReview ?? false, helpText: o.helpText ?? null, pendingCorrection: pending(fieldName),
  });
  const address = [s.address.line1, s.address.line2, s.address.city, `${s.address.state} ${s.address.postalCode}`].filter(Boolean).join(', ');
  const priorities = s.priorities.map(p => label(lookups.priorities, p)).join(', ');
  const interests = s.interestAreaCodes.map(c => label(lookups.interestAreas, c)).join(', ');
  const regions = s.regionCodes.map(c => label(lookups.regions, c)).join(', ');
  const hints: string[] = [];
  if (!s.preferredName) hints.push('Add a preferred name for greetings.');
  if (!s.mobilePhone) hints.push('Add a mobile number so colleges can reach you.');
  if (!s.priorities.length) hints.push('Choose your priorities to sort your offers.');
  if (!s.interestAreaCodes.length) hints.push('Pick the subjects you like.');
  return {
    completenessPercent: completeness(s), completenessHints: hints,
    sections: [
      { section: 'Identity', fields: [
        f('FirstName', 'Legal first name', s.firstName, { source: 'School record (DESE)', requiresReview: true, helpText: 'Your legal name comes from your school record.' }),
        f('MiddleName', 'Middle name', s.middleName, { source: 'School record (DESE)', requiresReview: true }),
        f('LastName', 'Legal last name', s.lastName, { source: 'School record (DESE)', requiresReview: true }),
        f('PreferredName', 'Preferred name', s.preferredName, { source: 'You', editable: true, helpText: 'We use this in greetings.' }),
        f('DateOfBirth', 'Date of birth', s.dateOfBirth, { source: 'School record (DESE)', requiresReview: true, displayValue: dobLong(s.dateOfBirth) }),
      ] },
      { section: 'School', fields: [
        f('Sasid', 'SASID', s.sasid, { source: 'School record (DESE)', displayValue: `******${s.sasid.slice(-4)}`, helpText: 'Shown with only the last four digits.' }),
        f('HighSchool', 'High school', s.highSchool, { source: 'School record (DESE)', requiresReview: true }),
        f('GraduationYear', 'Graduation year', String(s.graduationYear), { source: 'School record (DESE)', requiresReview: true }),
      ] },
      { section: 'Contact', fields: [
        f('Address', 'Address', address, { source: 'School record (DESE)', editable: true, requiresReview: true, helpText: 'A change to your address goes to DHE for review.' }),
        f('Email', 'Email', s.email, { source: 'Your account', editable: true, helpText: 'Colleges use this to reach you.' }),
        f('MobilePhone', 'Mobile phone', s.mobilePhone, { source: 'You', editable: true, displayValue: phoneDisplay(s.mobilePhone) }),
        f('SmsOptIn', 'Text messages', s.smsOptIn ? 'true' : 'false', { source: 'You', editable: true, displayValue: s.smsOptIn ? 'On' : 'Off' }),
        f('PreferredLanguage', 'Preferred language', s.preferredLanguage, { source: 'You', editable: true, displayValue: label(lookups.languages, s.preferredLanguage) }),
      ] },
      { section: 'Preferences', fields: [
        f('Priorities', 'What matters most', priorities, { source: 'You', editable: true, displayValue: priorities || 'Not chosen yet' }),
        f('InterestAreas', 'Subjects you like', interests, { source: 'You', editable: true, displayValue: interests || 'Not chosen yet' }),
        f('Regions', 'Where you would like to study', regions, { source: 'You', editable: true, displayValue: regions || 'Not chosen yet' }),
        f('HousingInterest', 'Housing', s.housingInterest, { source: 'You', editable: true, displayValue: s.housingInterest ?? 'Not chosen yet' }),
      ] },
    ],
  };
}

/** Preferred name 10, email 20, mobile 20, text choice 10, language 10, priorities 15, interest areas 15 (old ProfileService). */
export function completeness(s: StudentRec): number {
  let pct = 0;
  if (s.preferredName) pct += 10;
  if (s.email) pct += 20;
  if (s.mobilePhone) pct += 20;
  if (s.smsOptIn || s.mobilePhone) pct += 10;
  if (s.preferredLanguage) pct += 10;
  if (s.priorities.length) pct += 15;
  if (s.interestAreaCodes.length) pct += 15;
  return pct;
}

const validationFail = (errors: Record<string, string[]>): never => fail(400, 'VALIDATION_FAILED', undefined, { errors });

function addCorrection(db: MockDb, s: StudentRec, fieldName: string, requestedValue: string, reason: string): void {
  if (reason.trim().length < 10 || reason.trim().length > 500) fail(400, 'PROFILE_REASON_LENGTH');
  if (!requestedValue.trim()) validationFail({ requestedValue: ['Enter what it should say.'] });
  if (db.corrections.some(c => c.studentId === s.id && c.fieldName === fieldName)) fail(409, 'PROFILE_CORRECTION_OPEN');
  db.corrections.push({ id: newId(), studentId: s.id, fieldName, requestedValue: requestedValue.trim(), reason: reason.trim(), submittedAt: nowIso(), status: 'Submitted' });
  db.events.push({ id: newId(), studentId: s.id, eventType: 'ProfileUpdated', summary: `You asked DHE to correct your ${fieldName}.`, actorType: 'Student', occurredAt: nowIso() });
}

export const profileHandlers = [
  GET('/portal/profile', ctx => buildProfile(ctx.db, ctx.student())),

  PUT('/portal/profile/contact', async ctx => {
    const s = ctx.student(); const req = await ctx.body<UpdateContactRequest>(); const errors: Record<string, string[]> = {};
    const mobile = req.mobilePhone === undefined ? s.mobilePhone : req.mobilePhone;
    const digits = (req.mobilePhone ?? '').replace(/\D/g, '').replace(/^1(\d{10})$/, '$1');
    if (req.email !== undefined && !validEmail(req.email)) errors.email = ['Enter a valid email address.'];
    if (req.mobilePhone && digits.length !== 10) errors.mobilePhone = ['Enter a 10-digit US phone number.'];
    if (req.preferredLanguage && !LANGS.includes(req.preferredLanguage)) errors.preferredLanguage = ['Choose one of the supported languages.'];
    if (Object.keys(errors).length) return validationFail(errors);
    const finalMobile = req.mobilePhone === undefined ? mobile : digits ? `+1${digits}` : null;
    if (req.smsOptIn && !finalMobile) return fail(400, 'NOTIFY_SMS_NEEDS_MOBILE');
    mutate(d => {
      const x = d.students.find(r => r.id === s.id)!;
      if (req.preferredName !== undefined) x.preferredName = req.preferredName?.trim().slice(0, 60) || null;
      if (req.email !== undefined) x.email = req.email.trim();
      if (req.mobilePhone !== undefined) { x.mobilePhone = finalMobile; if (!finalMobile) x.smsOptIn = false; }
      if (req.smsOptIn !== undefined) x.smsOptIn = req.smsOptIn;
      if (req.preferredLanguage) x.preferredLanguage = req.preferredLanguage;
      d.events.push({ id: newId(), studentId: s.id, eventType: 'ProfileUpdated', summary: 'You updated your contact details.', actorType: 'Student', occurredAt: nowIso() });
    });
    return buildProfile(ctx.db, ctx.db.students.find(r => r.id === s.id)!);
  }),

  POST('/portal/profile/address', async ctx => {
    const s = ctx.student(); const a = await ctx.body<AddressChangeRequest>();
    if (!a.line1?.trim() || !a.city?.trim() || !a.state?.trim() || !a.postalCode?.trim()) return validationFail({ line1: ['Enter your full address.'] });
    mutate(d => addCorrection(d, s, 'Address', [a.line1, a.line2, a.city, `${a.state} ${a.postalCode}`].filter(Boolean).join(', '), 'Address change from the profile page.'));
    return buildProfile(ctx.db, s);
  }),

  POST('/portal/profile/corrections', async ctx => {
    const s = ctx.student(); const c = await ctx.body<CorrectionRequest>();
    mutate(d => addCorrection(d, s, c.fieldName, c.requestedValue ?? '', c.reason ?? ''));
    return buildProfile(ctx.db, s);
  }),

  GET('/portal/preferences', ctx => {
    const s = ctx.student();
    const dto: PreferencesDto = { priorities: s.priorities, interestAreaCodes: s.interestAreaCodes, regionCodes: s.regionCodes, housingInterest: s.housingInterest };
    return dto;
  }),
  PUT('/portal/preferences', async ctx => {
    const s = ctx.student(); const p = await ctx.body<PreferencesDto>();
    if (p.priorities.length > 3 || new Set(p.priorities).size !== p.priorities.length) return validationFail({ priorities: ['Pick up to three, each only once.'] });
    mutate(d => { const x = d.students.find(r => r.id === s.id)!; x.priorities = p.priorities; x.interestAreaCodes = p.interestAreaCodes.slice(0, 5); x.regionCodes = (p.regionCodes ?? []).slice(0, 7); x.housingInterest = p.housingInterest; });
    return p;
  }),
  GET('/portal/lookups', () => lookups),
];
