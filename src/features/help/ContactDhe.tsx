import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useSupportQuery } from '../../api';

/**
 * How to reach DHE when the portal cannot do what the student needs: the claim window closed, a claim can no longer be changed,
 * or claiming again is off. The phone and email come from Program Settings; one tap calls or writes.
 */
export function ContactDhe({ title, message, className = '' }: { title: string; message: string; className?: string }) {
  const { t } = useTranslation();
  const support = useSupportQuery().data;
  return (
    <div className={`alert alert-info mb-0 ${className}`} role="status">
      <p className="fw-semibold mb-1">
        <i className="bi bi-info-circle-fill me-2" aria-hidden="true" />
        {title}
      </p>
      <p className="mb-2">{message}</p>
      {support ? (
        <div className="d-flex flex-wrap gap-2">
          <a className="btn btn-outline-primary" href={`tel:${support.supportPhone}`}>
            <i className="bi bi-telephone me-2" aria-hidden="true" />
            {t('contact.call', 'Call {{phone}}', { phone: support.supportPhone })}
          </a>
          <a className="btn btn-outline-primary" href={`mailto:${support.supportEmail}`}>
            <i className="bi bi-envelope me-2" aria-hidden="true" />
            {t('contact.email', 'Email DHE')}
          </a>
        </div>
      ) : (
        <Link to="/portal/help">{t('contact.help', 'See how to contact DHE')}</Link>
      )}
    </div>
  );
}
