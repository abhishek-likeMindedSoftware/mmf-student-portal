import type { NotificationDto, NotificationPreferencesDto, NotificationType, Paged } from '@shared';
import { mutate } from '../db';
import { nowIso } from '../ids';
import { fail, GET, POST, PUT } from './kit';

const PAGE_SIZE = 20;

export const notificationHandlers = [
  GET('/portal/notifications', ctx => {
    const s = ctx.student(); const page = Math.max(1, Number(ctx.query.get('page') ?? 1));
    const all = ctx.db.notifications.filter(n => n.studentId === s.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const dto: Paged<NotificationDto> = {
      items: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(n => { const { studentId, ...rest } = n; void studentId; return rest; }), page, pageSize: PAGE_SIZE, totalCount: all.length,
    };
    return dto;
  }),
  POST('/portal/notifications/:id/read', ctx => {
    const s = ctx.student();
    mutate(d => { const n = d.notifications.find(x => x.id === ctx.param('id') && x.studentId === s.id); if (n && !n.readAt) n.readAt = nowIso(); });
    return {};
  }),
  POST('/portal/notifications/read-all', ctx => {
    const s = ctx.student();
    mutate(d => d.notifications.filter(n => n.studentId === s.id && !n.readAt).forEach(n => { n.readAt = nowIso(); }));
    return {};
  }),

  GET('/portal/notification-preferences', ctx => {
    const s = ctx.student();
    const dto: NotificationPreferencesDto = {
      items: ctx.db.notificationPrefs[s.id].map(p => ({ ...p, inAppLocked: p.type === 'Deadline' })), reminderDays: [30, 14, 3, 0], smsAvailable: !!s.mobilePhone && s.smsOptIn,
    };
    return dto;
  }),
  PUT('/portal/notification-preferences', async ctx => {
    const s = ctx.student(); const req = await ctx.body<NotificationPreferencesDto>();
    for (const i of req.items) {
      if (i.type === 'Deadline' && !i.inApp) return fail(400, 'NOTIFY_DEADLINE_INAPP_LOCKED');
      if (i.sms && !(s.mobilePhone && s.smsOptIn)) return fail(400, 'NOTIFY_SMS_NEEDS_MOBILE');
    }
    mutate(d => { d.notificationPrefs[s.id] = req.items.map(i => ({ type: i.type as NotificationType, inApp: i.type === 'Deadline' ? true : i.inApp, email: i.email, sms: i.sms })); });
    return { ...req, items: ctx.db.notificationPrefs[s.id].map(p => ({ ...p, inAppLocked: p.type === 'Deadline' })), reminderDays: [30, 14, 3, 0], smsAvailable: !!s.mobilePhone && s.smsOptIn };
  }),
];
