import { DateText, EmptyState } from '@shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { NotificationPreferencesDto, NotificationType } from '@shared';
import { useMarkAllNotificationsReadMutation, useMarkNotificationReadMutation, useNotificationPrefsQuery, useNotificationsQuery, useSaveNotificationPrefsMutation } from '../../api';
import { PageHeader, QueryBoundary, SectionCard } from '../../components';

const TYPE_LABEL: Record<NotificationType, string> = { Deadline: 'Deadlines', Offer: 'Offers', Claim: 'Claims', Document: 'Documents', Message: 'Messages', Profile: 'Profile', System: 'System' };

function Preferences({ prefs }: { prefs: NotificationPreferencesDto }) {
  const { t } = useTranslation();
  const [save] = useSaveNotificationPrefsMutation();
  const change = (type: NotificationType, channel: 'inApp' | 'email' | 'sms', value: boolean) =>
    void save({ ...prefs, items: prefs.items.map(i => (i.type === type ? { ...i, [channel]: value } : i)) });
  return (
    <>
      <div className="table-responsive">
        <table className="table align-middle mb-3">
          <caption className="visually-hidden">{t('notif.prefs', 'How we contact you')}</caption>
          <thead><tr><th scope="col">{t('notif.type', 'About')}</th><th scope="col">{t('notif.inApp', 'In the portal')}</th><th scope="col">{t('notif.email', 'Email')}</th><th scope="col">{t('notif.sms', 'Text')}</th></tr></thead>
          <tbody>
            {prefs.items.map(i => (
              <tr key={i.type}>
                <th scope="row" className="fw-normal">{t(`notif.t.${i.type}`, TYPE_LABEL[i.type])}</th>
                <td><input className="form-check-input" type="checkbox" aria-label={`${TYPE_LABEL[i.type]}: ${t('notif.inApp', 'In the portal')}`} checked={i.inApp} disabled={i.inAppLocked} onChange={e => change(i.type, 'inApp', e.target.checked)} />{i.inAppLocked && <span className="small text-secondary ms-2">{t('notif.locked', 'Always on')}</span>}</td>
                <td><input className="form-check-input" type="checkbox" aria-label={`${TYPE_LABEL[i.type]}: ${t('notif.email', 'Email')}`} checked={i.email} onChange={e => change(i.type, 'email', e.target.checked)} /></td>
                <td><input className="form-check-input" type="checkbox" aria-label={`${TYPE_LABEL[i.type]}: ${t('notif.sms', 'Text')}`} checked={i.sms} disabled={!prefs.smsAvailable} onChange={e => change(i.type, 'sms', e.target.checked)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!prefs.smsAvailable && <p className="small text-secondary">{t('notif.smsOff', 'Add a mobile number and turn on text messages in your profile to get texts.')}</p>}
      <p className="small text-secondary mb-0">{t('notif.schedule', 'Deadline reminders: {{days}} days before the deadline, and on the day.', { days: prefs.reminderDays.filter(d => d > 0).join(', ') })}</p>
    </>
  );
}

export function NotificationsPage() {
  const { t } = useTranslation();
  const list = useNotificationsQuery();
  const prefs = useNotificationPrefsQuery();
  const [markRead] = useMarkNotificationReadMutation();
  const [markAll] = useMarkAllNotificationsReadMutation();
  return (
    <>
      <PageHeader title={t('nav.notifications', 'Notifications')} actions={<button type="button" className="btn btn-outline-primary" onClick={() => void markAll()}>{t('notif.markAll', 'Mark all as read')}</button>} />
      <div className="row g-3">
        <div className="col-lg-6">
          <SectionCard title={t('notif.recent', 'Recent')}>
            <QueryBoundary query={list} lines={4}>
              {p => p.items.length === 0 ? <EmptyState icon="bell" message={t('notif.none', 'No notifications yet.')} /> : (
                <ul className="list-group list-group-flush">
                  {p.items.map(n => (
                    <li key={n.id} className="list-group-item px-0">
                      <div className="d-flex justify-content-between gap-2">
                        <div>
                          <div className={n.readAt ? '' : 'fw-bold'}>{!n.readAt && <span className="badge text-bg-primary me-2">{t('notif.new', 'New')}</span>}{n.linkUrl ? <Link to={n.linkUrl} onClick={() => void markRead(n.id)}>{n.title}</Link> : n.title}</div>
                          <div className="small text-secondary">{n.body}</div>
                          <div className="small text-secondary"><DateText value={n.createdAt} /></div>
                        </div>
                        {!n.readAt && <button type="button" className="btn btn-sm btn-link align-self-start" onClick={() => void markRead(n.id)}>{t('notif.markRead', 'Mark as read')}</button>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </QueryBoundary>
          </SectionCard>
        </div>
        <div className="col-lg-6"><SectionCard title={t('notif.prefs', 'How we contact you')}><QueryBoundary query={prefs} lines={4}>{p => <Preferences prefs={p} />}</QueryBoundary></SectionCard></div>
      </div>
    </>
  );
}
