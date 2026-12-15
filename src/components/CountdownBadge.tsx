import { daysUntil } from '@shared';
import { useTranslation } from 'react-i18next';

export function CountdownBadge({ deadline }: { deadline: string }) {
  const { t } = useTranslation();
  const days = daysUntil(deadline);
  const urgent = days <= 14;
  return (
    <span className={`badge ${urgent ? 'text-bg-warning' : 'text-bg-primary'} d-inline-flex align-items-center gap-1`}>
      <i className="bi bi-clock" aria-hidden="true" />
      {t('claim.daysLeft', '{{count}} days left to claim', { count: days })}
    </span>
  );
}
