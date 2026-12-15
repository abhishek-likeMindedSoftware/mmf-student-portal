import { LoadingPlaceholder } from '@shared';
import { useTranslation } from 'react-i18next';
import { useSupportQuery } from '../../api';
import { PageHeader, SectionCard } from '../../components';

export function LockedPage() {
  const { t } = useTranslation();
  const support = useSupportQuery().data;
  return (
    <div className="mx-auto" style={{ maxWidth: 560 }}>
      <PageHeader title={t('locked.title', 'We paused your sign-in')} />
      <SectionCard accent>
        <p>{t('locked.body', 'For your safety we stopped after several tries. This is common and it is not a problem with you. A DHE staff member can connect you to your record.')}</p>
        {!support ? <LoadingPlaceholder lines={2} /> : (
          <p className="mb-0"><i className="bi bi-telephone me-2" aria-hidden="true" /><a href={`tel:${support.supportPhone}`}>{support.supportPhone}</a><br /><i className="bi bi-envelope me-2" aria-hidden="true" /><a href={`mailto:${support.supportEmail}`}>{support.supportEmail}</a></p>
        )}
      </SectionCard>
    </div>
  );
}
