import type { ClaimEventType, ClaimReviewDto, ConfirmationDto, EmailPreviewDto, ErrorCode, Paged, ClaimEventDto, TrackerDto,
  SaveStep1Request, SaveStep2Request, SaveStep3Request, SaveStep4Request, SaveStep5Request, ChangeSelectionRequest, WithdrawRequest } from '@shared';
import { mutate } from '../db';
import type { ClaimRec, MockDb, StudentRec } from '../db.types';
import { acknowledgments, studentConsent } from '../fixtures/templates';
import { contentBlock } from '../fixtures/content';
import { institutionBySlug } from '../fixtures/institutions';
import { programsFor } from '../fixtures/programs';
import { term } from '../fixtures/term';
import { newId, nowIso } from '../ids';
import { claimDto, eventDto } from '../mappers';
import { ACTIVE_STATUSES, blockers, claimability, draftClaim, nextClaimNumber, renderConfirmationEmail, stepChecks, trackerFor, windowIsOpen } from '../rules/claims';
import { samplePdf } from '../rules/files';
import { regenerateTasks } from '../rules/tasks';
import { isUnder18 } from '../rules/student';
import { validEmail } from './validation';
import { fail, DELETE, GET, POST, PUT } from './kit';

const isActive = (c: ClaimRec) => (ACTIVE_STATUSES as readonly string[]).includes(c.status);
const CATEGORY: Record<ClaimEventType, 'claims' | 'offers' | 'profile'> = {
  OfferViewed: 'offers', OfferSaved: 'offers', ProfileUpdated: 'profile', DocumentUploaded: 'profile',
  ClaimStarted: 'claims', StepSaved: 'claims', ClaimSubmitted: 'claims', DeliveryQueued: 'claims', Delivered: 'claims', Acknowledged: 'claims', ClaimWithdrawn: 'claims', SelectionChanged: 'claims',
};

const getClaim = (db: MockDb, studentId: string, n: string): ClaimRec => db.claims.find(c => c.studentId === studentId && c.claimNumber === n) ?? fail(404, 'NOT_FOUND');
const getDraft = (db: MockDb, studentId: string, n: string): ClaimRec => { const c = getClaim(db, studentId, n); return c.status === 'Draft' ? c : fail(400, 'CLAIM_NOT_DRAFT'); };
const addEvent = (d: MockDb, studentId: string, eventType: ClaimEventType, summary: string, actorType: 'Student' | 'System' = 'Student') =>
  d.events.push({ id: newId(), studentId, eventType, summary, actorType, occurredAt: nowIso() });
const validationFail = (message: string, field = 'value'): never => fail(400, 'VALIDATION_FAILED', message, { errors: { [field]: [message] } });

function startDraft(d: MockDb, s: StudentRec, slug: string): ClaimRec {
  const now = nowIso(); const inst = institutionBySlug(slug)!;
  const claim: ClaimRec = {
    claimNumber: nextClaimNumber(d), studentId: s.id, offerSlug: slug, status: 'Draft', currentStep: 1, createdAt: now, lastSavedAt: now, submittedAt: null, withdrawnAt: null,
    programCode: null, programUndecided: false, housingInterest: null, accommodationFlag: false, llcInterest: false, typedName: null, profileConfirmed: false, contactConfirmed: false,
    contact: { email: s.email, mobilePhone: s.mobilePhone, smsOptIn: s.smsOptIn, communicationLanguage: s.preferredLanguage },
    acceptedAcknowledgmentCodes: [], grantedConsentCodes: [], requiresGuardianConsent: isUnder18(s),
    guardianConsent: { requestedAt: null, givenAt: null, guardianId: null }, delivery: { status: 'Queued', queuedAt: null, acknowledgedAt: null, failed: false },
  };
  d.claims.push(claim);
  addEvent(d, s.id, 'ClaimStarted', `You started a claim for ${inst.shortName}.`);
  return claim;
}

function withdraw(d: MockDb, claim: ClaimRec, kind: 'withdraw' | 'change'): void {
  const inst = institutionBySlug(claim.offerSlug)!;
  claim.status = 'Withdrawn'; claim.withdrawnAt = nowIso();
  const offer = d.offers.find(o => o.studentId === claim.studentId && o.institutionSlug === claim.offerSlug)!;
  offer.status = windowIsOpen(d) ? 'Available' : 'Expired';
  addEvent(d, claim.studentId, kind === 'change' ? 'SelectionChanged' : 'ClaimWithdrawn', kind === 'change' ? `You changed your selection from ${inst.shortName}.` : `You withdrew your claim for ${inst.shortName}.`);
  d.notifications.push({ id: newId(), studentId: claim.studentId, type: 'Claim', title: `Claim ${claim.claimNumber} withdrawn`, body: `${inst.shortName} will be told.`, linkUrl: '/portal/activity', createdAt: nowIso(), readAt: null });
  // After-claim tasks belong to the claim that no longer exists; the "Claim your spot" task opens again.
  d.tasks = d.tasks.filter(t => !(t.studentId === claim.studentId && (t.stage === 'AfterClaim' || t.stage === 'GetReady') && !t.documentRequestId));
  const spot = d.tasks.find(t => t.studentId === claim.studentId && t.templateCode === 'CLAIM_SPOT'); if (spot) spot.status = 'NotStarted';
}

function ensureWithdrawable(d: MockDb, claim: ClaimRec): void {
  if (!isActive(claim)) fail(400, 'CLAIM_NOT_WITHDRAWABLE');
  const deadline = new Date(term.changeSelectionDeadlineAt ?? term.claimDeadlineAt);
  if (d.dev.claimWindowClosed || new Date() > deadline) fail(400, 'CLAIM_CHANGE_DEADLINE_PASSED');
}

export const claimHandlers = [
  GET('/portal/claims/current', ctx => {
    const s = ctx.student();
    const mine = ctx.db.claims.filter(c => c.studentId === s.id && (c.status === 'Draft' || isActive(c))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return mine[0] ? claimDto(ctx.db, mine[0]) : null;
  }),

  POST('/portal/claims', async ctx => {
    const s = ctx.student(); const { offerSlug, discardDraft } = await ctx.body<{ offerSlug: string; discardDraft?: boolean }>();
    const offer = ctx.db.offers.find(o => o.studentId === s.id && o.institutionSlug === offerSlug) ?? fail(404, 'OFFER_NOT_FOUND');
    const existing = draftClaim(ctx.db, s.id);
    if (existing?.offerSlug === offerSlug) return claimDto(ctx.db, existing);
    if (existing && !discardDraft) return fail(409, 'CLAIM_DRAFT_EXISTS', `You have a claim in progress for ${institutionBySlug(existing.offerSlug)!.shortName}. Discard it to start this one.`);
    const can = claimability(ctx.db, offer);
    if (!can.canClaim) {
      const code: ErrorCode = can.reasonCode === 'OFFER_ADDITIONAL_STEP' ? 'OFFER_NOT_CLAIMABLE' : can.reasonCode ?? 'OFFER_NOT_CLAIMABLE';
      return fail(400, code, can.reasonText ?? undefined);
    }
    const claim = mutate(d => {
      if (existing) d.claims = d.claims.filter(c => c.claimNumber !== existing.claimNumber);
      return startDraft(d, d.students.find(x => x.id === s.id)!, offerSlug);
    });
    return claimDto(ctx.db, claim);
  }),

  GET('/portal/claims/:n', ctx => claimDto(ctx.db, getClaim(ctx.db, ctx.student().id, ctx.param('n')))),

  PUT('/portal/claims/:n/steps/:step', async ctx => {
    const s = ctx.student(); const step = Number(ctx.param('step')); const body = await ctx.body<Record<string, unknown>>();
    getDraft(ctx.db, s.id, ctx.param('n'));
    mutate(d => {
      const c = getDraft(d, s.id, ctx.param('n')); const inst = institutionBySlug(c.offerSlug)!;
      if (step === 1) c.profileConfirmed = (body as unknown as SaveStep1Request).profileConfirmed === true;
      else if (step === 2) {
        const { programCode, undecided } = body as unknown as SaveStep2Request;
        if (undecided) { c.programUndecided = true; c.programCode = null; }
        else if (programsFor(c.offerSlug).some(p => p.code === programCode && p.directAdmissionEligible)) { c.programCode = programCode; c.programUndecided = false; }
        else validationFail('Choose one of the programs shown.', 'programCode');
      } else if (step === 3) {
        const { housingInterest, accommodationFlag, llcInterest } = body as unknown as SaveStep3Request;
        if (!['OnCampus', 'Commute', 'Undecided'].includes(housingInterest)) validationFail('Choose your housing interest.', 'housingInterest');
        if (housingInterest === 'OnCampus' && !inst.housingAvailable) fail(400, 'CLAIM_HOUSING_NOT_AVAILABLE');
        c.housingInterest = housingInterest;
        // The two extras only apply to students planning to live on campus.
        c.accommodationFlag = housingInterest === 'OnCampus' && !!accommodationFlag;
        c.llcInterest = housingInterest === 'OnCampus' && !!llcInterest;
      } else if (step === 4) {
        const r = body as unknown as SaveStep4Request;
        if (!validEmail(r.email ?? '')) validationFail('Enter a valid email address.', 'email');
        if (r.smsOptIn && !r.mobilePhone) fail(400, 'NOTIFY_SMS_NEEDS_MOBILE');
        c.contact = { email: r.email, mobilePhone: r.mobilePhone || null, smsOptIn: !!r.smsOptIn, communicationLanguage: r.communicationLanguage };
        c.contactConfirmed = true;
        const stu = d.students.find(x => x.id === s.id)!; // Step 4 also updates the profile.
        stu.email = r.email; stu.mobilePhone = r.mobilePhone || null; stu.smsOptIn = !!r.smsOptIn; stu.preferredLanguage = r.communicationLanguage ?? stu.preferredLanguage;
      } else if (step === 5) {
        const r = body as unknown as SaveStep5Request;
        c.acceptedAcknowledgmentCodes = acknowledgments.filter(a => r.acceptedAcknowledgmentCodes?.includes(a.code)).map(a => a.code);
        c.grantedConsentCodes = r.grantedConsentCodes?.includes(studentConsent.code) ? [studentConsent.code] : [];
        const legal = `${s.firstName} ${s.lastName}`.toLowerCase();
        const typed = (r.typedName ?? '').trim().replace(/\s+/g, ' ');
        if (typed && typed.toLowerCase() !== legal) validationFail('Type your full legal name exactly as it appears in your profile.', 'typedName');
        c.typedName = typed || null;
        if (c.requiresGuardianConsent && !c.guardianConsent.requestedAt && d.guardianAccess.some(a => a.studentId === s.id && a.status === 'Active')) {
          c.guardianConsent.requestedAt = nowIso();
          d.notifications.push({ id: newId(), studentId: s.id, type: 'Claim', title: 'Consent requested', body: 'We asked your parent or guardian to give consent.', linkUrl: '/portal/claim/review', createdAt: nowIso(), readAt: null });
        }
      } else validationFail('Unknown step.', 'step');
      c.lastSavedAt = nowIso();
      if (step >= c.currentStep && step < 6) c.currentStep = step + 1;
    });
    return claimDto(ctx.db, getClaim(ctx.db, s.id, ctx.param('n')));
  }),

  GET('/portal/claims/:n/review', ctx => {
    const s = ctx.student(); const c = getClaim(ctx.db, s.id, ctx.param('n'));
    const dto: ClaimReviewDto = { claim: claimDto(ctx.db, c), steps: stepChecks(c), blockers: c.status === 'Draft' ? blockers(ctx.db, c, s) : [] };
    return dto;
  }),

  POST('/portal/claims/:n/submit', ctx => {
    const s = ctx.student();
    return mutate(d => {
      const c = getDraft(d, s.id, ctx.param('n'));
      const first = blockers(d, c, s)[0];
      if (first) return fail(first.code === 'CLAIM_WINDOW_CLOSED' || first.code === 'CLAIM_STEP_INCOMPLETE' ? 400 : 400, first.code, first.message);
      const now = nowIso(); const inst = institutionBySlug(c.offerSlug)!;
      c.status = 'Submitted'; c.submittedAt = now; c.lastSavedAt = now; c.currentStep = 6;
      c.delivery = { status: 'Queued', queuedAt: now, acknowledgedAt: null, failed: false };
      d.offers.find(o => o.studentId === s.id && o.institutionSlug === c.offerSlug)!.status = 'Claimed';
      addEvent(d, s.id, 'ClaimSubmitted', `You claimed your spot at ${inst.shortName}. Claim ${c.claimNumber}.`);
      addEvent(d, s.id, 'DeliveryQueued', `Your claim was queued to send to ${inst.shortName}.`, 'System');
      const email = renderConfirmationEmail(d, c); d.emails.push(email);
      d.notifications.push({ id: newId(), studentId: s.id, type: 'Claim', title: `You claimed your spot at ${inst.shortName}`, body: `Claim ${c.claimNumber} was submitted.`, linkUrl: `/portal/claim/${c.claimNumber}/confirmation`, createdAt: now, readAt: null });
      d.documents.push({ id: newId(), studentId: s.id, category: 'ClaimReceipt', fileName: `Claim receipt ${c.claimNumber}.pdf`, contentType: 'application/pdf', sizeBytes: 42_000, uploadedAt: now, source: 'System', requestId: null, removed: false });
      d.documentRequests.push({ id: newId(), studentId: s.id, requestedBy: inst.shortName, title: 'Final high school transcript', instructions: 'Ask your school counselor to send an official copy after graduation, or upload a copy here.', dueDate: null, status: 'Requested', returnReason: null });
      regenerateTasks(d, d.students.find(x => x.id === s.id)!);
      return claimDto(d, c);
    });
  }),

  DELETE('/portal/claims/:n', ctx => {
    const s = ctx.student();
    mutate(d => { const c = getDraft(d, s.id, ctx.param('n')); d.claims = d.claims.filter(x => x.claimNumber !== c.claimNumber); });
    return {};
  }),

  GET('/portal/claims/:n/confirmation', ctx => {
    const s = ctx.student(); const c = getClaim(ctx.db, s.id, ctx.param('n'));
    const block = contentBlock('claim_next_steps', s.preferredLanguage)!;
    const dto: ConfirmationDto = {
      claim: claimDto(ctx.db, c), nextSteps: { ...block, bodyMarkdown: block.bodyMarkdown.replace('**The college**', `**${institutionBySlug(c.offerSlug)!.shortName}**`) },
      tracker: trackerFor(c) as TrackerDto, emailSentAt: ctx.db.emails.find(e => e.claimNumber === c.claimNumber)?.sentAt ?? null,
    };
    return dto;
  }),

  GET('/portal/claims/:n/email', ctx => {
    const c = getClaim(ctx.db, ctx.student().id, ctx.param('n'));
    const e = ctx.db.emails.find(x => x.claimNumber === c.claimNumber) ?? fail(404, 'NOT_FOUND');
    const dto: EmailPreviewDto = { subject: e.subject, html: e.html, sentAt: e.sentAt };
    return dto;
  }),

  GET('/portal/claims/:n/receipt', ctx => {
    const c = getClaim(ctx.db, ctx.student().id, ctx.param('n'));
    return samplePdf(`Claim receipt ${c.claimNumber} - ${institutionBySlug(c.offerSlug)!.name}`);
  }),

  POST('/portal/claims/:n/withdraw', async ctx => {
    const s = ctx.student(); const { reasonCode } = await ctx.body<WithdrawRequest>();
    if (!reasonCode) return validationFail('Choose a reason.', 'reasonCode');
    return mutate(d => { const c = getClaim(d, s.id, ctx.param('n')); ensureWithdrawable(d, c); withdraw(d, c, 'withdraw'); return claimDto(d, c); });
  }),

  POST('/portal/claims/:n/change-selection', async ctx => {
    const s = ctx.student(); const { reasonCode, newOfferSlug } = await ctx.body<ChangeSelectionRequest>();
    if (!reasonCode) return validationFail('Choose a reason.', 'reasonCode');
    return mutate(d => {
      const c = getClaim(d, s.id, ctx.param('n')); ensureWithdrawable(d, c);
      const target = d.offers.find(o => o.studentId === s.id && o.institutionSlug === newOfferSlug) ?? fail(404, 'OFFER_NOT_FOUND');
      if (target.institutionSlug === c.offerSlug || target.offerType !== 'DirectAdmission' || target.status !== 'Available') fail(400, 'OFFER_NOT_CLAIMABLE');
      withdraw(d, c, 'change');
      return claimDto(d, startDraft(d, d.students.find(x => x.id === s.id)!, newOfferSlug));
    });
  }),

  GET('/portal/activity', ctx => {
    const s = ctx.student(); const filter = ctx.query.get('filter'); const page = Math.max(1, Number(ctx.query.get('page') ?? 1)); const pageSize = 20;
    const all = ctx.db.events.filter(e => e.studentId === s.id && (!filter || CATEGORY[e.eventType] === filter)).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
    const active = ctx.db.claims.find(c => c.studentId === s.id && isActive(c));
    const dto: Paged<ClaimEventDto> & { tracker: TrackerDto | null } = { items: all.slice((page - 1) * pageSize, page * pageSize).map(eventDto), page, pageSize, totalCount: all.length, tracker: trackerFor(active) };
    return dto;
  }),
];
