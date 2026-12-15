import { daysUntil, type ClaimSummaryDto, type HomeDto, type NavCountsDto, type NextStep, type WelcomeDto } from '@shared';
import { mutate } from '../db';
import type { ClaimRec, MockDb, StudentRec } from '../db.types';
import { contentBlock } from '../fixtures/content';
import { institutionBySlug } from '../fixtures/institutions';
import { term } from '../fixtures/term';
import { eventDto, taskDto } from '../mappers';
import { activeClaim, draftClaim, trackerFor } from '../rules/claims';
import { regenerateTasks, sortTasks } from '../rules/tasks';
import { displayName } from '../rules/student';
import { GET, POST, PUT } from './kit';

export const claimSummary = (c: ClaimRec): ClaimSummaryDto => ({
  claimNumber: c.claimNumber, status: c.status, institutionShortName: institutionBySlug(c.offerSlug)!.shortName, offerSlug: c.offerSlug,
  currentStep: c.currentStep, lastSavedAt: c.lastSavedAt, submittedAt: c.submittedAt,
});

function nextStep(db: MockDb, s: StudentRec): { step: NextStep; claim: ClaimRec | undefined } {
  const active = activeClaim(db, s.id);
  const draft = draftClaim(db, s.id);
  const lastWithdrawn = [...db.claims].reverse().find(c => c.studentId === s.id && c.status === 'Withdrawn');
  if (!s.onboarding.completed && !s.onboarding.skipped) return { step: 'FinishWelcome', claim: undefined };
  if (active) return { step: active.status === 'Acknowledged' ? 'Received' : 'Submitted', claim: active };
  if (draft) return { step: draft.requiresGuardianConsent && !draft.guardianConsent.givenAt && draft.currentStep >= 5 ? 'WaitingForConsent' : 'ResumeDraft', claim: draft };
  if (lastWithdrawn) return { step: 'Withdrawn', claim: lastWithdrawn };
  return { step: 'ReviewOffers', claim: undefined };
}

const unreadMessages = (db: MockDb, studentId: string) =>
  db.threads.filter(t => t.studentId === studentId).reduce((n, t) => n + t.messages.filter(m => m.senderType !== 'Student' && !m.readByStudent).length, 0);

export function buildHome(db: MockDb, s: StudentRec): HomeDto {
  regenerateTasks(db, s);
  const offers = db.offers.filter(o => o.studentId === s.id && o.status !== 'Expired');
  const direct = offers.filter(o => o.offerType === 'DirectAdmission').sort((a, b) => a.costs.estimatedNetCost - b.costs.estimatedNetCost);
  const { step, claim } = nextStep(db, s);
  const tasks = sortTasks(db.tasks.filter(t => t.studentId === s.id && t.status !== 'Done')).slice(0, 3);
  return {
    displayName: displayName(s), term, daysLeft: daysUntil(term.claimDeadlineAt), offerCount: offers.length, collegeCount: new Set(offers.map(o => o.institutionSlug)).size,
    lowestNetCost: direct[0] ? { amount: direct[0].costs.estimatedNetCost, institutionShortName: institutionBySlug(direct[0].institutionSlug)!.shortName, slug: direct[0].institutionSlug } : null,
    nextStep: step, claim: claim ? claimSummary(claim) : null, tracker: trackerFor(claim),
    tasks: tasks.map(t => taskDto(t)),
    recentActivity: db.events.filter(e => e.studentId === s.id).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)).slice(0, 5).map(eventDto),
    showOnboardingReminder: s.onboarding.skipped && !s.onboarding.completed,
  };
}

export const homeHandlers = [
  GET('/portal/home', ctx => mutate(d => buildHome(d, ctx.student()))),

  GET('/portal/nav-counts', ctx => {
    const s = ctx.student();
    const dto: NavCountsDto = {
      tasks: ctx.db.tasks.filter(t => t.studentId === s.id && t.status !== 'Done').length,
      documents: ctx.db.documentRequests.filter(r => r.studentId === s.id && (r.status === 'Requested' || r.status === 'Returned')).length,
      messages: unreadMessages(ctx.db, s.id),
      notifications: ctx.db.notifications.filter(n => n.studentId === s.id && !n.readAt).length,
    };
    return dto;
  }),

  GET('/portal/welcome', ctx => {
    const s = ctx.student();
    const offers = ctx.db.offers.filter(o => o.studentId === s.id && o.status !== 'Expired');
    const dto: WelcomeDto = {
      intro: contentBlock('welcome_intro', s.preferredLanguage)!, offerCount: offers.length,
      collegeCount: new Set(offers.map(o => o.institutionSlug)).size, daysLeft: daysUntil(term.claimDeadlineAt),
    };
    return dto;
  }),

  PUT('/portal/onboarding', async ctx => {
    const s = ctx.student(); const { step } = await ctx.body<{ step: number }>();
    mutate(d => { const x = d.students.find(r => r.id === s.id)!; x.onboarding.step = Math.max(x.onboarding.step, step); });
    return {};
  }),
  POST('/portal/onboarding/skip', ctx => {
    const s = ctx.student();
    mutate(d => { const x = d.students.find(r => r.id === s.id)!; x.onboarding.skipped = true; });
    return {};
  }),
  POST('/portal/onboarding/complete', ctx => {
    const s = ctx.student();
    mutate(d => { const x = d.students.find(r => r.id === s.id)!; x.onboarding.completed = true; x.onboarding.skipped = false; x.onboarding.step = 3; });
    return {};
  }),
];
