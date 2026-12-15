import type { TaskStage } from '@shared';
import type { MockDb, StudentRec, TaskRec } from '../db.types';
import { institutionBySlug } from '../fixtures/institutions';
import { term } from '../fixtures/term';
import { addDays, newId, toDate } from '../ids';
import { isUnder18 } from './student';

type Condition = 'HasOffers' | 'Under18' | 'NoActiveClaim' | 'ClaimSubmitted' | 'HousingOnCampus';
interface Template {
  code: string; title: string; stage: TaskStage; when: Condition; mode: 'System' | 'Student';
  due?: { rule: 'beforeDeadline' | 'beforeTermStart' | 'afterSubmitted'; days: number }; linkUrl?: string;
}

/** Checklist templates (old TaskEngine, simplified). Idempotent: never duplicates a task and never reopens a Done one. */
const TEMPLATES: Template[] = [
  { code: 'REVIEW_OFFERS', title: 'Review your offers', stage: 'ReviewOffers', when: 'HasOffers', mode: 'Student', linkUrl: '/portal/offers' },
  { code: 'COMPARE', title: 'Compare your top choices', stage: 'ReviewOffers', when: 'HasOffers', mode: 'Student', linkUrl: '/portal/compare' },
  { code: 'COST_PLAN', title: 'Make a cost plan', stage: 'ReviewOffers', when: 'HasOffers', mode: 'Student', linkUrl: '/portal/planner' },
  { code: 'INVITE_GUARDIAN', title: 'Invite a parent or guardian', stage: 'ReviewOffers', when: 'Under18', mode: 'Student', due: { rule: 'beforeDeadline', days: 14 }, linkUrl: '/portal/family' },
  { code: 'CLAIM_SPOT', title: 'Claim your spot', stage: 'Claim', when: 'HasOffers', mode: 'System', due: { rule: 'beforeDeadline', days: 0 }, linkUrl: '/portal/claim' },
  { code: 'WELCOME_EMAIL', title: 'Watch for your welcome email from {institution}', stage: 'AfterClaim', when: 'ClaimSubmitted', mode: 'Student', due: { rule: 'afterSubmitted', days: 7 } },
  { code: 'FINAL_TRANSCRIPT', title: 'Submit your final transcript to {institution}', stage: 'AfterClaim', when: 'ClaimSubmitted', mode: 'Student', due: { rule: 'beforeTermStart', days: 60 }, linkUrl: '/portal/documents' },
  { code: 'HOUSING', title: 'Apply for housing at {institution}', stage: 'GetReady', when: 'HousingOnCampus', mode: 'Student', due: { rule: 'beforeTermStart', days: 120 } },
  { code: 'FAFSA', title: 'Complete the FAFSA or MASFA', stage: 'GetReady', when: 'ClaimSubmitted', mode: 'Student', due: { rule: 'beforeTermStart', days: 120 } },
  { code: 'ORIENTATION', title: 'Sign up for orientation at {institution}', stage: 'GetReady', when: 'ClaimSubmitted', mode: 'Student', due: { rule: 'beforeTermStart', days: 45 } },
];

const STAGE_ORDER: TaskStage[] = ['ReviewOffers', 'Claim', 'AfterClaim', 'GetReady'];

export function dueDate(t: Template, submittedAt: string | null): string | null {
  if (!t.due) return null;
  if (t.due.rule === 'beforeDeadline') return toDate(addDays(term.claimDeadlineAt, -t.due.days));
  if (t.due.rule === 'beforeTermStart') return toDate(addDays(`${term.startDate}T12:00:00Z`, -t.due.days));
  return submittedAt ? toDate(addDays(submittedAt, t.due.days)) : null;
}

export function regenerateTasks(db: MockDb, student: StudentRec): void {
  const offers = db.offers.filter(o => o.studentId === student.id && o.status !== 'Expired');
  const claim = db.claims.find(c => c.studentId === student.id && ['Submitted', 'Delivered', 'Acknowledged'].includes(c.status)) ?? null;
  const institution = claim ? institutionBySlug(claim.offerSlug) : null;
  const applies: Record<Condition, boolean> = {
    HasOffers: offers.length > 0,
    Under18: isUnder18(student),
    NoActiveClaim: offers.length > 0 && !claim,
    ClaimSubmitted: !!claim,
    HousingOnCampus: claim?.housingInterest === 'OnCampus',
  };

  for (const t of TEMPLATES) {
    if (!applies[t.when]) continue;
    const needsInstitution = t.title.includes('{institution}');
    if (needsInstitution && !institution) continue;
    let task = db.tasks.find(x => x.studentId === student.id && x.templateCode === t.code);
    if (!task) {
      task = {
        id: newId(), studentId: student.id, templateCode: t.code, title: needsInstitution ? t.title.replace('{institution}', institution!.shortName) : t.title,
        stage: t.stage, dueDate: dueDate(t, claim?.submittedAt ?? null), status: 'NotStarted', completionMode: t.mode,
        institutionShortName: needsInstitution ? institution!.shortName : null, linkUrl: t.linkUrl ?? null, documentRequestId: null,
      } satisfies TaskRec;
      db.tasks.push(task);
    }
    if (t.code === 'CLAIM_SPOT' && claim && task.status !== 'Done') task.status = 'Done';
  }

  // Document requests become tasks and complete when Accepted.
  for (const r of db.documentRequests.filter(x => x.studentId === student.id)) {
    let task = db.tasks.find(x => x.documentRequestId === r.id);
    if (!task) {
      task = {
        id: newId(), studentId: student.id, templateCode: 'DOC_REQUEST', title: r.title, stage: 'AfterClaim', dueDate: r.dueDate, status: 'NotStarted',
        completionMode: 'System', institutionShortName: r.requestedBy, linkUrl: '/portal/documents', documentRequestId: r.id,
      };
      db.tasks.push(task);
    }
    if (r.status === 'Accepted') task.status = 'Done';
    else if (r.status === 'Returned' && task.status === 'Done') task.status = 'NotStarted';
  }
}

export const sortTasks = (tasks: TaskRec[]): TaskRec[] =>
  [...tasks].sort((a, b) => STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage));
