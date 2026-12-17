import { useTranslation } from 'react-i18next';
import type { TaskDto, TaskStage } from '@shared';
import { EmptyState } from '@shared';
import { useTasksQuery } from '../../api';
import { PageHeader, QueryBoundary, SectionCard, Stepper } from '../../components';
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
        {tasks => tasks.length === 0 ? <EmptyState icon="list-check" message={t('checklist.empty', 'Nothing to do right now.')} /> : <Checklist tasks={tasks} />}
      </QueryBoundary>
    </>
  );
}

/** The stages in order: a stepper shows which are finished and which is next, and each stage card counts what is done in it. */
function Checklist({ tasks }: { tasks: TaskDto[] }) {
  const { t } = useTranslation();
  const stages = STAGES
    .map(s => {
      const items = tasks.filter(x => x.stage === s.stage);
      return { ...s, title: t(`checklist.stage.${s.stage}`, s.label), items, done: items.filter(x => x.status === 'Done').length };
    })
    .filter(s => s.items.length > 0);
  const doneCount = tasks.filter(x => x.status === 'Done').length;
  const firstOpen = stages.findIndex(s => s.done < s.items.length);
  // The stage to work on now; when everything is done the last stage stays highlighted.
  const current = firstOpen === -1 ? stages.length : firstOpen + 1;

  return (
    <div className="d-grid gap-3">
      <SectionCard>
        <Stepper steps={stages.map(s => s.title)} current={current} />
        <p className="mb-0 text-secondary" aria-live="polite">
          {firstOpen === -1
            ? t('checklist.allDone', 'You have done every task on your checklist.')
            : t('checklist.progress', '{{done}} of {{total}} tasks done', { done: doneCount, total: tasks.length })}
        </p>
      </SectionCard>
      {stages.map(s => {
        const complete = s.done === s.items.length;
        return (
          <SectionCard
            key={s.stage}
            title={s.title}
            headerActions={(
              <span className={`mmf-chip ${complete ? 'tone-green' : 'tone-blue'}`}>
                {complete && <i className="bi bi-check-lg" aria-hidden="true" />}
                {complete ? t('checklist.stageDone', 'Done') : t('checklist.stageCount', '{{done}} of {{total}} done', { done: s.done, total: s.items.length })}
              </span>
            )}
          >
            <ul className="list-group list-group-flush">{s.items.map(i => <TaskRow key={i.id} task={i} />)}</ul>
          </SectionCard>
        );
      })}
    </div>
  );
}
