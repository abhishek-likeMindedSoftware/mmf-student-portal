import type { ClaimBlockReason, ErrorCode, TrackerDto } from '@shared';
import { acknowledgments, confirmationEmail, studentConsent } from '../fixtures/templates';
import { institutionBySlug } from '../fixtures/institutions';
import { programsFor } from '../fixtures/programs';
import { term } from '../fixtures/term';
import type { ClaimRec, EmailRec, MockDb, OfferRec, StudentRec } from '../db.types';
import { addHours, newId, nowIso } from '../ids';
import { displayName } from './student';

export const ACTIVE_STATUSES = ['Submitted', 'Delivered', 'Acknowledged'] as const;
export const SENT_AFTER_MS = 5_000;
export const DELIVERED_AFTER_MS = 10_000;

export const merge = (text: string, vars: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);

export const activeClaim = (db: MockDb, studentId: string): ClaimRec | undefined =>
  db.claims.find(c => c.studentId === studentId && (ACTIVE_STATUSES as readonly string[]).includes(c.status));
export const draftClaim = (db: MockDb, studentId: string): ClaimRec | undefined =>
  db.claims.find(c => c.studentId === studentId && c.status === 'Draft');

export const windowIsOpen = (db: MockDb, now = new Date()): boolean =>
  !db.dev.claimWindowClosed && now >= new Date(term.claimWindowOpensAt) && now <= new Date(term.claimDeadlineAt);

export interface Claimability { canClaim: boolean; reasonCode: ClaimBlockReason | null; reasonText: string | null }

/** Claim my spot shows only when the offer is Available and Direct Admission, the window is open and no other claim is active (plan 9.4). */
export function claimability(db: MockDb, offer: OfferRec): Claimability {
  const mine = activeClaim(db, offer.studentId);
  if (mine?.offerSlug === offer.institutionSlug) return { canClaim: false, reasonCode: 'CLAIM_ACTIVE_EXISTS', reasonText: `You claimed your spot here (${mine.claimNumber}).` };
  if (offer.status === 'Expired') return { canClaim: false, reasonCode: 'OFFER_NOT_AVAILABLE', reasonText: 'This offer expired when the claim window closed.' };
  if (offer.status !== 'Available') return { canClaim: false, reasonCode: 'OFFER_NOT_AVAILABLE', reasonText: `This offer is ${offer.status.toLowerCase()}.` };
  if (offer.offerType === 'AdditionalStepRequired') {
    return { canClaim: false, reasonCode: 'OFFER_ADDITIONAL_STEP', reasonText: offer.additionalStepNote ?? 'The college needs an additional step before you can claim this offer.' };
  }
  if (!windowIsOpen(db)) return { canClaim: false, reasonCode: 'CLAIM_WINDOW_CLOSED', reasonText: 'The claim window is closed.' };
  if (mine) {
    const inst = institutionBySlug(mine.offerSlug)!;
    return { canClaim: false, reasonCode: 'CLAIM_ACTIVE_EXISTS', reasonText: `You already have a claim at ${inst.shortName}. Change your selection from Activity to claim a spot here.` };
  }
  return { canClaim: true, reasonCode: null, reasonText: null };
}

/** Delivery follows timestamps: Sent after 5 seconds, Delivered after 10, Acknowledged when the college acknowledges (plan 9.4). */
export function advanceDeliveries(db: MockDb, now = Date.now()): void {
  for (const c of db.claims) {
    if (!(ACTIVE_STATUSES as readonly string[]).includes(c.status) || !c.delivery.queuedAt) continue;
    const elapsed = now - new Date(c.delivery.queuedAt).getTime();
    const inst = institutionBySlug(c.offerSlug)!;
    if (c.delivery.acknowledgedAt) {
      if (c.status !== 'Acknowledged') {
        c.status = 'Acknowledged'; c.delivery.status = 'Acknowledged';
        db.events.push({ id: newId(), studentId: c.studentId, eventType: 'Acknowledged', summary: `${inst.shortName} confirmed it has your claim.`, actorType: 'Institution', occurredAt: c.delivery.acknowledgedAt });
      }
    } else if (db.dev.deliveryFails || c.delivery.failed) {
      c.delivery.failed = true; c.delivery.status = elapsed >= SENT_AFTER_MS ? 'Failed' : 'Queued';
    } else if (elapsed >= DELIVERED_AFTER_MS) {
      if (c.status === 'Submitted') {
        c.status = 'Delivered';
        db.events.push({ id: newId(), studentId: c.studentId, eventType: 'Delivered', summary: `${inst.shortName} received your claim.`, actorType: 'System', occurredAt: nowIso() });
      }
      c.delivery.status = 'Delivered';
    } else c.delivery.status = elapsed >= SENT_AFTER_MS ? 'Sent' : 'Queued';
  }
}

/** The student never sees a failure: a failed delivery shows as "still sending" (plan 9.5). */
export function trackerFor(claim: ClaimRec | undefined): TrackerDto | null {
  if (!claim || !(ACTIVE_STATUSES as readonly string[]).includes(claim.status)) return null;
  const d = claim.delivery;
  const sentDone = !d.failed && (d.status === 'Sent' || d.status === 'Delivered' || d.status === 'Acknowledged');
  const received = d.status === 'Acknowledged';
  return {
    deliveryStatus: d.failed ? 'Queued' : d.status,
    steps: [
      { key: 'Submitted', label: 'Submitted', state: 'done', at: claim.submittedAt },
      { key: 'SentToCollege', label: 'Sent to college', state: sentDone ? 'done' : 'current', at: sentDone ? d.queuedAt : null },
      { key: 'ReceivedByCollege', label: 'Received by college', state: received ? 'done' : sentDone ? 'current' : 'upcoming', at: received ? d.acknowledgedAt : null },
    ],
  };
}

export interface StepCheck { step: number; title: string; valid: boolean; message: string | null }
export const STEP_TITLES = ['Confirm your profile', 'Choose your program', 'Start term and housing', 'Contact and communication', 'Acknowledgments and consent', 'Review and submit'];

export function stepChecks(claim: ClaimRec): StepCheck[] {
  const requiredAcks = acknowledgments.filter(a => a.isRequired).map(a => a.code);
  const ok = [
    claim.profileConfirmed,
    !!claim.programCode || claim.programUndecided,
    claim.housingInterest !== null,
    claim.contactConfirmed,
    requiredAcks.every(c => claim.acceptedAcknowledgmentCodes.includes(c)) && claim.grantedConsentCodes.includes(studentConsent.code) && !!claim.typedName,
  ];
  const missing = ['Confirm that your profile is correct.', 'Choose a program or say you are not sure yet.', 'Choose your housing interest.', 'Check your contact details.', 'Accept every agreement and type your full legal name.'];
  return ok.map((valid, i) => ({ step: i + 1, title: STEP_TITLES[i], valid, message: valid ? null : missing[i] }));
}

export function blockers(db: MockDb, claim: ClaimRec, student: StudentRec): { code: ErrorCode; message: string }[] {
  const out: { code: ErrorCode; message: string }[] = [];
  if (!windowIsOpen(db)) out.push({ code: 'CLAIM_WINDOW_CLOSED', message: 'The claim window is closed.' });
  const offer = db.offers.find(o => o.studentId === claim.studentId && o.institutionSlug === claim.offerSlug);
  if (!offer || (offer.status !== 'Available' && offer.status !== 'Claimed')) out.push({ code: 'CLAIM_OFFER_UNAVAILABLE', message: 'This offer changed and can no longer be claimed.' });
  const other = db.claims.find(c => c.studentId === claim.studentId && c.claimNumber !== claim.claimNumber && (ACTIVE_STATUSES as readonly string[]).includes(c.status));
  if (other) out.push({ code: 'CLAIM_ACTIVE_EXISTS', message: 'You already have a claimed spot. Change your selection from Activity first.' });
  if (stepChecks(claim).some(s => !s.valid)) out.push({ code: 'CLAIM_STEP_INCOMPLETE', message: 'Finish every step before you submit.' });
  if (claim.requiresGuardianConsent && !claim.guardianConsent.givenAt) {
    const hasGuardian = db.guardianAccess.some(a => a.studentId === student.id && a.status === 'Active');
    out.push(hasGuardian
      ? { code: 'CLAIM_GUARDIAN_CONSENT_REQUIRED', message: 'Ask a parent or guardian to give consent before you submit.' }
      : { code: 'CLAIM_NO_GUARDIAN', message: 'You need a parent or guardian to give consent. Invite one in Family Access, or contact DHE for help.' });
  }
  return out;
}

export function renderConfirmationEmail(db: MockDb, claim: ClaimRec): EmailRec {
  const student = db.students.find(s => s.id === claim.studentId)!;
  const inst = institutionBySlug(claim.offerSlug)!;
  const program = programsFor(claim.offerSlug).find(p => p.code === claim.programCode)?.name ?? 'Undecided';
  const vars = {
    name: displayName(student), institution: inst.name, claim: claim.claimNumber, term: term.name, program,
    deadline: new Date(term.claimDeadlineAt).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' }),
  };
  return { claimNumber: claim.claimNumber, subject: merge(confirmationEmail.subject, vars), html: merge(confirmationEmail.html, vars), sentAt: claim.submittedAt ?? nowIso() };
}

export const nextClaimNumber = (db: MockDb): string => {
  db.claimSequence += 1;
  return `DA-2027-${String(db.claimSequence).padStart(6, '0')}`;
};

export const hoursAgo = (h: number): string => addHours(nowIso(), -h);
