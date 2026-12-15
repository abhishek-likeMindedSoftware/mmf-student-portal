import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router-dom';
import { useFamilyEndMutation, useFamilyMeQuery } from '../../api';
import { PageHeader } from '../../components';
import { LinkEnded } from './OpenLinkPage';

/** The family pages: only with the short session a secure link starts. Without it (or after it ends) there is just the "link no longer works" message. */
export function RequireFamilySession() {
  const { t } = useTranslation();
  const me = useFamilyMeQuery();
  const [end, ending] = useFamilyEndMutation();
  if (me.isLoading) return <p role="status" className="text-secondary">{t('common.loading', 'Loading…')}</p>;
  if (me.error || !me.data) return <div className="mx-auto" style={{ maxWidth: 560 }}><PageHeader title={t('invite.title', 'Family invitation')} /><LinkEnded /></div>;
  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 small text-secondary">
        <span><i className="bi bi-person-check me-2" aria-hidden="true" />{t('family.signedAs', 'Viewing as {{name}}', { name: me.data.guardianName })}</span>
        <button type="button" className="btn btn-sm btn-outline-secondary" disabled={ending.isLoading} onClick={async () => { await end().unwrap().catch(() => undefined); window.location.assign('/'); }}>{t('family.leave', 'Leave this view')}</button>
      </div>
      <Outlet />
    </>
  );
}
