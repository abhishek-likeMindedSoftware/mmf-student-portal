import { MoneyText } from '@shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useHomeQuery } from '../../api';
import { CountdownBadge, PageHeader, QueryBoundary, SectionCard, StatCard } from '../../components';
import { TaskRow } from '../checklist';
import { ActivityList } from '../activity/ActivityList';
import { NextStepBanner } from './NextStepBanner';

export function HomePage() {
  const { t } = useTranslation();
  const q = useHomeQuery();
  return (
    <QueryBoundary query={q} lines={6}>
      {h => (
        <>
          <PageHeader title={t('home.hello', 'Hello, {{name}}', { name: h.displayName })} subtitle={t('home.sub', 'Here is where you stand for {{term}}.', { term: h.term.name })} actions={<CountdownBadge deadline={h.term.claimDeadlineAt} />} />
          {h.showOnboardingReminder && (
            <div className="alert alert-info d-flex flex-wrap justify-content-between align-items-center gap-2" role="status">
              <span>{t('home.onboardingReminder', 'You skipped the welcome steps. Finish them to sort your offers by what matters to you.')}</span>
              <Link to="/portal/welcome" className="btn btn-sm btn-outline-primary">{t('home.finishWelcomeCta', 'Continue setup')}</Link>
            </div>
          )}
          <div className="mb-4"><NextStepBanner home={h} /></div>
          <div className="row g-3 mb-4">
            <div className="col-sm-4"><StatCard icon="mortarboard" label={t('home.offers', 'Offers')} value={h.offerCount} supporting={t('home.fromColleges', 'from {{count}} colleges', { count: h.collegeCount })} /></div>
            <div className="col-sm-4"><StatCard tone="amber" icon="hourglass-split" label={t('home.daysLeft', 'Days left to claim')} value={h.daysLeft} supporting={t('home.deadlineNote', 'Until the claim deadline')} /></div>
            <div className="col-sm-4"><StatCard icon="piggy-bank" label={t('home.lowest', 'Lowest estimated net cost')} value={h.lowestNetCost ? <MoneyText amount={h.lowestNetCost.amount} /> : '—'} supporting={h.lowestNetCost ? `${h.lowestNetCost.institutionShortName} · ${t('common.sampleFigure', 'sample figure')}` : undefined} /></div>
          </div>
          <div className="row g-3">
            <div className="col-lg-6">
              <SectionCard title={t('home.nextTasks', 'Next tasks')} headerActions={<Link to="/portal/checklist" className="small">{t('home.seeAll', 'See all')}</Link>}>
                {h.tasks.length === 0 ? <p className="text-secondary mb-0">{t('checklist.empty', 'Nothing to do right now.')}</p> : <ul className="list-group list-group-flush">{h.tasks.map(x => <TaskRow key={x.id} task={x} />)}</ul>}
              </SectionCard>
            </div>
            <div className="col-lg-6">
              <SectionCard title={t('home.recent', 'Recent activity')} headerActions={<Link to="/portal/activity" className="small">{t('home.seeAll', 'See all')}</Link>}>
                {h.recentActivity.length === 0 ? <p className="text-secondary mb-0">{t('home.noActivity', 'Nothing yet.')}</p> : <ActivityList events={h.recentActivity} />}
              </SectionCard>
            </div>
          </div>
        </>
      )}
    </QueryBoundary>
  );
}
