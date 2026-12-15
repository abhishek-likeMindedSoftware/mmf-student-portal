import type { FindRecordRequest, FindRecordResponse, IdentityQuestionSetDto, LinkSummaryDto, VerifyIdentityRequest, VerifyIdentityResponse } from '@shared';
import { mutate } from '../db';
import { identityDistractors, identityPrompts } from '../fixtures/people';
import { newId } from '../ids';
import { displayName, isUnder18 } from '../rules/student';
import { term } from '../fixtures/term';
import { fail, GET, POST } from './kit';

const MAX_FIND_MISSES = 2;
const MAX_FAILED_SETS = 3;
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
const CODES = ['HIGH_SCHOOL', 'MIDDLE_SCHOOL', 'GRAD_YEAR', 'STREET_NUMBER', 'PHONE_LAST4'] as const;
/** Three of the five are asked; each failed set moves the window along, so a retry sees different questions. */
const asked = (failedSets: number) => [0, 1, 2].map(i => CODES[(failedSets + i) % CODES.length]);

/** Four choices (the right answer plus three wrong ones from the fixture lists), shuffled, then "None of these". */
function choicesFor(code: (typeof CODES)[number], right: string): string[] {
  const wrong = identityDistractors[code].filter(c => c !== right).slice(0, 3);
  const four = [right, ...wrong].sort(() => Math.random() - 0.5);
  return [...four, 'None of these'];
}

export const linkingHandlers = [
  POST('/portal/link/find', async ctx => {
    const { user } = ctx.user();
    const own = user.studentId ? ctx.db.students.find(s => s.id === user.studentId) : undefined;
    if (own && own.linkStatus !== 'NotLinked') return fail(400, 'LINK_ALREADY_LINKED');
    const req = await ctx.body<FindRecordRequest>();
    const match = ctx.db.students.find(s =>
      fold(s.firstName) === fold(req.firstName ?? '') && fold(s.lastName) === fold(req.lastName ?? '') && s.dateOfBirth === req.dateOfBirth,
    );
    if (match?.linkStatus === 'Locked') return fail(400, 'LINK_LOCKED');
    const free = match && (match.linkStatus === 'NotLinked' || match.id === user.studentId) ? match : undefined;
    if (free) {
      mutate(d => { d.users.find(u => u.id === user.id)!.candidateStudentId = free.id; });
      const res: FindRecordResponse = {
        result: 'Matched', attemptsLeft: MAX_FIND_MISSES,
        match: { maskedName: `${free.firstName} ${free.lastName[0]}.`, highSchool: free.highSchool, classYear: free.graduationYear, sasidLast4: free.sasid.slice(-4) },
      };
      return res;
    }
    const misses = mutate(d => { const u = d.users.find(x => x.id === user.id)!; u.findMisses = (u.findMisses ?? 0) + 1; return u.findMisses; });
    const res: FindRecordResponse = { result: misses >= MAX_FIND_MISSES ? 'HelpRequired' : 'NoMatch', match: null, attemptsLeft: Math.max(0, MAX_FIND_MISSES - misses) };
    return res;
  }),

  POST('/portal/link/questions', ctx => {
    const { user } = ctx.user();
    const candidate = ctx.db.students.find(s => s.id === (user.candidateStudentId ?? user.studentId));
    if (!candidate) return fail(400, 'LINK_NO_CANDIDATE');
    if (candidate.linkStatus === 'Locked') return fail(400, 'LINK_LOCKED');
    const questions = asked(candidate.failedSets).map(code => {
      const correct = candidate.identityAnswers[code];
      return { code, prompt: identityPrompts[code], choices: choicesFor(code, correct), correct };
    });
    const attemptId = newId();
    mutate(d => {
      d.linkSets = d.linkSets.filter(x => x.userId !== user.id);
      d.linkSets.push({ attemptId, userId: user.id, studentId: candidate.id, questions });
    });
    const set: IdentityQuestionSetDto = { attemptId, questions: questions.map(({ code, prompt, choices }) => ({ code, prompt, choices })) };
    return set;
  }),

  POST('/portal/link/verify', async ctx => {
    const { user } = ctx.user();
    const req = await ctx.body<VerifyIdentityRequest>();
    const set = ctx.db.linkSets.find(x => x.userId === user.id && x.attemptId === req.attemptId);
    if (!set) return fail(400, 'LINK_NO_CANDIDATE');
    const student = ctx.db.students.find(s => s.id === set.studentId)!;
    if (student.linkStatus === 'Locked') return fail(400, 'LINK_LOCKED');
    const allRight = set.questions.every(q => req.answers.find(a => a.code === q.code)?.choice === q.correct);
    const result = mutate(d => {
      const s = d.students.find(x => x.id === student.id)!;
      d.linkSets = d.linkSets.filter(x => x.attemptId !== set.attemptId);
      if (allRight) {
        s.linkStatus = 'LinkedByVerification'; s.linkedUserId = user.id; s.failedSets = 0;
        const u = d.users.find(x => x.id === user.id)!; u.studentId = s.id; u.displayName = `${s.firstName} ${s.lastName}`;
        return { result: 'Passed', setsLeft: MAX_FAILED_SETS } as VerifyIdentityResponse;
      }
      s.failedSets += 1;
      if (s.failedSets >= MAX_FAILED_SETS) { s.linkStatus = 'Locked'; s.linkedUserId = user.id; d.users.find(x => x.id === user.id)!.studentId = s.id; }
      return { result: s.failedSets >= MAX_FAILED_SETS ? 'Locked' : 'Failed', setsLeft: Math.max(0, MAX_FAILED_SETS - s.failedSets) } as VerifyIdentityResponse;
    });
    return result;
  }),

  GET('/portal/link/summary', ctx => {
    const s = ctx.student();
    const dto: LinkSummaryDto = {
      displayName: displayName(s), offerCount: ctx.db.offers.filter(o => o.studentId === s.id && o.status !== 'Expired').length,
      claimDeadlineAt: term.claimDeadlineAt, isUnder18: isUnder18(s),
    };
    return dto;
  }),
];
