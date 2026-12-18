import { formatTime } from '@shared';
import { useTranslation } from 'react-i18next';
import { useAuth, useEndImpersonation } from '../app/hooks';

/** Shown on every page while DHE staff are signed in as the student: who, until when, and a way to end it. */
export function ImpersonationBanner() {
  const { t } = useTranslation();
  const { user, impersonation } = useAuth();
  const { end, ending } = useEndImpersonation();
  if (!user || !impersonation) return null;

  return (
    <section className="alert alert-warning rounded-0 mb-0 py-2 d-flex flex-wrap align-items-center justify-content-center gap-2 text-center"
      aria-label={t('impersonation.region', 'Staff sign-in')}>
      <p className="mb-0">
        <i className="bi bi-person-badge me-2" aria-hidden="true" />
        {t('impersonation.banner', '{{staff}} (DHE staff) is signed in as {{student}}. Changes are saved and recorded under the staff name. This session ends at {{time}} ET.', {
          staff: impersonation.staffName,
          student: user.displayName,
          time: formatTime(impersonation.endsAt),
        })}
      </p>
      <button type="button" className="btn btn-dark" disabled={ending} onClick={() => void end()}>
        {t('impersonation.end', 'End session')}
      </button>
    </section>
  );
}
