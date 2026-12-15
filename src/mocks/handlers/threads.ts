import type { MessageDto, NewThreadRequest, ThreadDto, ThreadSummaryDto } from '@shared';
import { mutate } from '../db';
import type { MockDb, ThreadRec } from '../db.types';
import { institutionBySlug } from '../fixtures/institutions';
import { newId, nowIso } from '../ids';
import { documentDto } from '../mappers';
import { fail, GET, POST } from './kit';

const summary = (t: ThreadRec): ThreadSummaryDto => ({
  id: t.id, subject: t.subject, withLabel: t.withLabel, category: t.category, status: t.status, lastMessageAt: t.lastMessageAt,
  unreadCount: t.messages.filter(m => m.senderType !== 'Student' && !m.readByStudent).length,
});

const full = (db: MockDb, t: ThreadRec): ThreadDto => ({
  ...summary(t),
  messages: t.messages.map((m): MessageDto => ({
    id: m.id, senderType: m.senderType, senderLabel: m.senderLabel, body: m.body, sentAt: m.sentAt,
    attachments: m.documentIds.map(id => db.documents.find(d => d.id === id)).filter(Boolean).map(d => documentDto(d!, db)),
  })),
});

const own = (db: MockDb, studentId: string, id: string): ThreadRec => db.threads.find(t => t.id === id && t.studentId === studentId) ?? fail(404, 'NOT_FOUND');
const cleanBody = (body: string | undefined): string => {
  const b = (body ?? '').trim();
  if (b.length < 2 || b.length > 2000) fail(400, 'VALIDATION_FAILED', 'Write between 2 and 2,000 characters.', { errors: { body: ['Write between 2 and 2,000 characters.'] } });
  return b;
};

export const threadHandlers = [
  GET('/portal/threads', ctx => ctx.db.threads.filter(t => t.studentId === ctx.student().id).sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt)).map(summary)),
  GET('/portal/threads/:id', ctx => full(ctx.db, own(ctx.db, ctx.student().id, ctx.param('id')))),

  POST('/portal/threads', async ctx => {
    const s = ctx.student(); const r = await ctx.body<NewThreadRequest>();
    if (!r.subject?.trim()) return fail(400, 'VALIDATION_FAILED', 'Add a subject.', { errors: { subject: ['Add a subject.'] } });
    const body = cleanBody(r.body); const now = nowIso();
    const inst = r.institutionSlug ? institutionBySlug(r.institutionSlug) : null;
    return mutate(d => {
      const t: ThreadRec = {
        id: newId(), studentId: s.id, subject: r.subject.trim(), withLabel: inst?.shortName ?? 'DHE', category: 'General', status: 'Open', lastMessageAt: now,
        messages: [{ id: newId(), senderType: 'Student', senderLabel: 'You', body, sentAt: now, documentIds: [], readByStudent: true }],
      };
      d.threads.push(t);
      return full(d, t);
    });
  }),

  POST('/portal/threads/:id/messages', async ctx => {
    const s = ctx.student(); const { body, documentIds } = await ctx.body<{ body: string; documentIds?: string[] }>();
    const text = cleanBody(body);
    return mutate(d => {
      const t = own(d, s.id, ctx.param('id'));
      if (t.status === 'Closed') return fail(400, 'THREAD_CLOSED');
      const now = nowIso();
      t.messages.push({ id: newId(), senderType: 'Student', senderLabel: 'You', body: text, sentAt: now, documentIds: (documentIds ?? []).filter(id => d.documents.some(x => x.id === id && x.studentId === s.id)), readByStudent: true });
      t.lastMessageAt = now;
      return full(d, t);
    });
  }),

  POST('/portal/threads/:id/read', ctx => {
    const s = ctx.student();
    mutate(d => own(d, s.id, ctx.param('id')).messages.forEach(m => { m.readByStudent = true; }));
    return {};
  }),
];
