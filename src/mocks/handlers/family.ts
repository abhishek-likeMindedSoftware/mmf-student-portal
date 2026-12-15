import type { ConsentDto, FamilyPlanDto, FamilyStudentDto, GiveConsentRequest, InvitePreviewDto, LoginResponse } from '@shared';
import { daysUntil } from '@shared';
import { mutate, session } from '../db';
import type { ClaimRec, GuardianAccessRec, MockDb } from '../db.types';
import { lookups } from '../fixtures/lookups';
import { guardianConsent } from '../fixtures/templates';
import { institutionBySlug } from '../fixtures/institutions';
import { programsFor } from '../fixtures/programs';
import { term } from '../fixtures/term';
import { addHours, newId, nowIso } from '../ids';
import { guardianConsentText, offerCard } from '../mappers';
import { ACTIVE_STATUSES, trackerFor } from '../rules/claims';
import { displayName, toMe } from '../rules/student';
import { claimSummary } from './home';
import { fail, GET, POST } from './kit';

const maskEmail = (e: string) => e.replace(/^(.).*(@.*)$/, '$1***$2');
const studentName = (db: MockDb, a: GuardianAccessRec) => displayName(db.students.find(s => s.id === a.studentId)!);

function inviteByToken(db: MockDb, token: string): GuardianAccessRec {
  const a = db.guardianAccess.find(x => x.token === token) ?? fail(404, 'NOT_FOUND');
  if (a.status === 'Revoked') return fail(404, 'NOT_FOUND');
  if (a.status === 'Expired' || (a.status === 'Invited' && a.expiresAt && a.expiresAt < nowIso())) return fail(400, 'GUARDIAN_INVITE_EXPIRED');
  return a;
}

const familyStudent = (db: MockDb, a: GuardianAccessRec): FamilyStudentDto => ({
  studentId: a.studentId, displayName: studentName(db, a), canSeeOffers: a.canSeeOffers, canSeeClaimStatus: a.canSeeClaimStatus, canGetReminders: a.canGetReminders,
});

function accessFor(db: MockDb, guardianId: string, studentId: string): GuardianAccessRec {
  const a = db.guardianAccess.find(x => x.guardianId === guardianId && x.studentId === studentId);
  if (!a || a.status !== 'Active') return fail(403, 'GUARDIAN_ACCESS_REVOKED');
  return a;
}

/** Consent applies to a claim in progress (Requested) or one already submitted with consent (Given). */
const consentClaims = (db: MockDb, studentId: string): ClaimRec[] =>
  db.claims.filter(c => c.studentId === studentId && c.requiresGuardianConsent && ((c.status === 'Draft' && c.guardianConsent.requestedAt) || (ACTIVE_STATUSES as readonly string[]).includes(c.status)));

function consentDto(db: MockDb, c: ClaimRec): ConsentDto {
  const inst = institutionBySlug(c.offerSlug)!;
  return {
    claimNumber: c.claimNumber, studentName: studentName(db, { studentId: c.studentId } as GuardianAccessRec), institutionName: inst.name,
    programName: programsFor(c.offerSlug).find(p => p.code === c.programCode)?.name ?? null, termName: term.name,
    consent: { code: guardianConsent.code, version: guardianConsent.version, text: guardianConsentText(db, c) },
    status: c.guardianConsent.givenAt ? 'Given' : 'Requested', givenAt: c.guardianConsent.givenAt,
  };
}

const claimForGuardian = (db: MockDb, guardianId: string, n: string): ClaimRec => {
  const c = db.claims.find(x => x.claimNumber === n) ?? fail(404, 'NOT_FOUND');
  accessFor(db, guardianId, c.studentId);
  return c;
};

export const familyHandlers = [
  GET('/family/invites/:token', ctx => {
    const a = inviteByToken(ctx.db, ctx.param('token'));
    const dto: InvitePreviewDto = {
      studentFirstName: ctx.db.students.find(s => s.id === a.studentId)!.firstName, relationshipLabel: lookups.relationships.find(r => r.code === a.relationshipCode)?.label ?? a.relationshipCode,
      inviteEmailMasked: maskEmail(a.inviteEmail), status: a.status, expiresAt: a.expiresAt ?? nowIso(),
    };
    return dto;
  }),

  // The guardian signs in with MyMassGov (simulated): the account for the invited email, made on first use.
  POST('/auth/family/mymassgov', async ctx => {
    const { inviteToken } = await ctx.body<{ inviteToken: string }>();
    const a = inviteByToken(ctx.db, inviteToken);
    const existing = ctx.db.users.find(u => u.email.toLowerCase() === a.inviteEmail.toLowerCase());
    if (existing && !existing.roles.includes('Guardian')) return fail(400, 'GUARDIAN_INVITE_EMAIL_MISMATCH');
    const user = existing ?? mutate(d => {
      const guardianId = `gdn-${newId()}`; const userId = `usr-${newId()}`;
      const [first, ...rest] = a.inviteEmail.split('@')[0].split(/[._-]+/).map(w => w.charAt(0).toUpperCase() + w.slice(1));
      d.guardians.push({ id: guardianId, userId, firstName: first, lastName: rest.join(' '), email: a.inviteEmail });
      const u = { id: userId, email: a.inviteEmail, password: '', displayName: [first, ...rest].join(' '), roles: ['Guardian' as const], guardianId, emailVerified: true };
      d.users.push(u);
      return u;
    });
    session.set(user.id);
    const res: LoginResponse = { accessToken: `mock.${user.id}`, accessTokenExpiresAt: addHours(nowIso(), 1), user: toMe(ctx.db, user) };
    return res;
  }),

  POST('/family/invites/:token/accept', ctx => {
    const g = ctx.guardian(); const a = inviteByToken(ctx.db, ctx.param('token'));
    if (g.email.toLowerCase() !== a.inviteEmail.toLowerCase()) return fail(400, 'GUARDIAN_INVITE_EMAIL_MISMATCH');
    return mutate(d => { const acc = d.guardianAccess.find(x => x.id === a.id)!; acc.guardianId = g.id; acc.status = 'Active'; return familyStudent(d, acc); });
  }),

  GET('/family/students', ctx => {
    const g = ctx.guardian();
    return ctx.db.guardianAccess.filter(a => a.guardianId === g.id && a.status === 'Active').map(a => familyStudent(ctx.db, a));
  }),

  GET('/family/students/:studentId', ctx => {
    const g = ctx.guardian(); const a = accessFor(ctx.db, g.id, ctx.param('studentId')); const db = ctx.db;
    const offers = db.offers.filter(o => o.studentId === a.studentId && o.status !== 'Expired');
    const current = db.claims.filter(c => c.studentId === a.studentId && c.status !== 'Withdrawn').sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0];
    const shownClaim = current && current.status !== 'Draft' ? current : undefined;
    const dto: FamilyPlanDto = {
      student: familyStudent(db, a), term, daysLeft: daysUntil(term.claimDeadlineAt),
      offers: a.canSeeOffers ? offers.map(offerCard) : null,
      claim: a.canSeeClaimStatus && shownClaim ? claimSummary(shownClaim) : null, tracker: a.canSeeClaimStatus ? trackerFor(shownClaim) : null,
      consentRequests: consentClaims(db, a.studentId).map(c => ({ claimNumber: c.claimNumber, institutionShortName: institutionBySlug(c.offerSlug)!.shortName, status: c.guardianConsent.givenAt ? 'Given' : 'Requested' })),
    };
    return dto;
  }),

  GET('/family/consents/:n', ctx => consentDto(ctx.db, claimForGuardian(ctx.db, ctx.guardian().id, ctx.param('n')))),

  POST('/family/consents/:n', async ctx => {
    const g = ctx.guardian(); const r = await ctx.body<GiveConsentRequest>();
    const c0 = claimForGuardian(ctx.db, g.id, ctx.param('n'));
    if (!r.agree) return fail(400, 'VALIDATION_FAILED');
    return mutate(d => {
      const c = d.claims.find(x => x.claimNumber === c0.claimNumber)!;
      if (!c.guardianConsent.givenAt) {
        c.guardianConsent.givenAt = nowIso(); c.guardianConsent.guardianId = g.id;
        d.events.push({ id: newId(), studentId: c.studentId, eventType: 'StepSaved', summary: 'A parent or guardian gave consent for your claim.', actorType: 'Guardian', occurredAt: nowIso() });
        d.notifications.push({ id: newId(), studentId: c.studentId, type: 'Claim', title: 'Your guardian gave consent', body: 'You can now review and submit your claim.', linkUrl: '/portal/claim/review', createdAt: nowIso(), readAt: null });
      }
      return consentDto(d, c);
    });
  }),
];
