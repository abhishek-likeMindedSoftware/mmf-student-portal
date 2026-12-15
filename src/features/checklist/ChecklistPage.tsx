import { useTranslation } from 'react-i18next';
import type { TaskStage } from '@shared';
import { EmptyState } from '@shared';
import { useTasksQuery } from '../../api';
import { PageHeader, QueryBoundary, SectionCard } from '../../components';
import { TaskRow } from './TaskRow';

const STAGES: { stage: TaskStage; label: string }[] = [
  { stage: 'ReviewOffers', label: 'Review your offers' }, { stage: 'Claim', label: 'Claim your spot' },
  { stage: 'AfterClaim', label: 'After you claim' }, { stage: 'GetReady', label: 'Get ready for fall' },
];

export function ChecklistPage() {
  const { t } = useTranslation();
  const q = useTasksQuery();
  return (
    <>
      <PageHeader title={t('nav.checklist', 'Checklist')} subtitle={t('checklist.subtitle', 'Everything to do, in order.')} />
      <QueryBoundary query={q} lines={6}>
        {tasks => tasks.length === 0 ? <EmptyState icon="list-check" message={t('checklist.empty', 'Nothing to do right now.')} /> : (
          <div className="d-grid gap-3">
            {STAGES.map(s => {
              const items = tasks.filter(x => x.stage === s.stage);
              return items.length === 0 ? null : (
                <SectionCard key={s.stage} title={t(`checklist.stage.${s.stage}`, s.label)}>
                  <ul className="list-group list-group-flush">{items.map(i => <TaskRow key={i.id} task={i} />)}</ul>
                </SectionCard>
              );
            })}
          </div>
        )}
      </QueryBoundary>
    </>
  );
}
