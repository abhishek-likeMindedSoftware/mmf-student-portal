import { DateText } from '@shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useLinkSummaryQuery } from '../../api';
import { PageHeader, QueryBoundary, SectionCard } from '../../components';

export function RecordLinkedPage() {
  const { t } = useTranslation();
  const q = useLinkSummaryQuery();
  return (
    <div className="mx-auto" style={{ maxWidth: 560 }}>
      <PageHeader title={t('done.title', "You're connected")} />
      <QueryBoundary query={q}>
        {s => (
          <SectionCard accent>
            <p className="fs-5">{t('done.hello', 'Welcome, {{name}}.', { name: s.displayName })}</p>
            <p>{t('done.offers', 'You have {{count}} offers to review.', { count: s.offerCount })} {t('done.deadline', 'The claim deadline is')} <strong><DateText value={s.claimDeadlineAt} /></strong>.</p>
            {s.isUnder18 && <div className="alert alert-info"><i className="bi bi-people me-2" aria-hidden="true" />{t('done.under18', 'Because you are under 18, a parent or guardian may need to give consent before you claim a spot.')}</div>}
            <Link className="btn btn-primary" to="/portal/welcome">{t('common.continue', 'Continue')}</Link>
          </SectionCard>
        )}
      </QueryBoundary>
    </div>
  );
}
