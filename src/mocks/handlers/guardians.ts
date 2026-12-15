import type { GuardianAccessDto, InviteGuardianRequest, UpdateGuardianPermissionsRequest } from '@shared';
import { mutate } from '../db';
import type { GuardianAccessRec, MockDb } from '../db.types';
import { addDays, newId, nowIso } from '../ids';
import { validEmail } from './validation';
import { fail, DELETE, GET, POST, PUT } from './kit';

export const INVITE_DAYS = 14;
const status = (a: GuardianAccessRec) => (a.status === 'Invited' && a.expiresAt && a.expiresAt < nowIso() ? 'Expired' : a.status);

export const accessDto = (db: MockDb, a: GuardianAccessRec): GuardianAccessDto => {
  const g = a.guardianId ? db.guardians.find(x => x.id === a.guardianId) : null;
  return {
    id: a.id, inviteEmail: a.inviteEmail, guardianName: g ? `${g.firstName} ${g.lastName}` : null, relationshipCode: a.relationshipCode, status: status(a),
    canSeeOffers: a.canSeeOffers, canSeeClaimStatus: a.canSeeClaimStatus, canGetReminders: a.canGetReminders, invitedAt: a.invitedAt, expiresAt: a.expiresAt,
  };
};

const own = (db: MockDb, studentId: string, id: string) => db.guardianAccess.find(a => a.id === id && a.studentId === studentId) ?? fail(404, 'NOT_FOUND');
const validationFail = (message: string, field: string): never => fail(400, 'VALIDATION_FAILED', message, { errors: { [field]: [message] } });

export const guardianHandlers = [
  GET('/portal/guardians', ctx => ctx.db.guardianAccess.filter(a => a.studentId === ctx.student().id && a.status !== 'Revoked').map(a => accessDto(ctx.db, a))),

  POST('/portal/guardians', async ctx => {
    const s = ctx.student(); const r = await ctx.body<InviteGuardianRequest>();
    const email = r.inviteEmail?.trim() ?? '';
    if (!validEmail(email)) return validationFail('Enter a valid email address.', 'inviteEmail');
    if (email.toLowerCase() === s.email.toLowerCase()) return validationFail("Use your parent or guardian's email, not your own.", 'inviteEmail');
    if (!r.canSeeOffers && !r.canSeeClaimStatus && !r.canGetReminders) return validationFail('Choose at least one thing they can see.', 'permissions');
    if (ctx.db.guardianAccess.some(a => a.studentId === s.id && a.inviteEmail.toLowerCase() === email.toLowerCase() && (a.status === 'Invited' || a.status === 'Active'))) return fail(409, 'GUARDIAN_ALREADY_INVITED');
    return mutate(d => {
      const now = nowIso();
      const a: GuardianAccessRec = {
        id: newId(), studentId: s.id, guardianId: null, inviteEmail: email, relationshipCode: r.relationshipCode, status: 'Invited', canSeeOffers: r.canSeeOffers,
        canSeeClaimStatus: r.canSeeClaimStatus, canGetReminders: r.canGetReminders, invitedAt: now, expiresAt: addDays(now, INVITE_DAYS), token: newId().replace(/-/g, ''),
      };
      d.guardianAccess.push(a);
      return accessDto(d, a);
    });
  }),

  PUT('/portal/guardians/:id', async ctx => {
    const s = ctx.student(); const r = await ctx.body<UpdateGuardianPermissionsRequest>();
    if (!r.canSeeOffers && !r.canSeeClaimStatus && !r.canGetReminders) return validationFail('Choose at least one thing they can see.', 'permissions');
    return mutate(d => { const a = own(d, s.id, ctx.param('id')); a.canSeeOffers = r.canSeeOffers; a.canSeeClaimStatus = r.canSeeClaimStatus; a.canGetReminders = r.canGetReminders; return accessDto(d, a); });
  }),

  POST('/portal/guardians/:id/resend', ctx => {
    const s = ctx.student();
    return mutate(d => { const a = own(d, s.id, ctx.param('id')); a.status = 'Invited'; a.expiresAt = addDays(nowIso(), INVITE_DAYS); return accessDto(d, a); });
  }),

  /** Takes effect on the guardian's next request. */
  DELETE('/portal/guardians/:id', ctx => {
    const s = ctx.student();
    return mutate(d => { const a = own(d, s.id, ctx.param('id')); a.status = 'Revoked'; return accessDto(d, a); });
  }),
];
