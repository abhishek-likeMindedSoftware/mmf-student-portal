import { DateText, type TrackerDto } from '@shared';
import { useTranslation } from 'react-i18next';

const ICON: Record<string, string> = { submitted: 'send-check', sent: 'envelope-arrow-up', delivered: 'envelope-arrow-up', received: 'building-check', acknowledged: 'building-check' };

/** Submitted, Sent to college, Received by college. Never shows a failure to the student (plan 9.5). */
export function ClaimTracker({ tracker, horizontal = true }: { tracker: TrackerDto; horizontal?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="mmf-trackwrap">
    <ol className={`mmf-track ${horizontal ? 'horizontal' : 'vertical'}`} aria-label={t('tracker.label', 'Claim progress')}>
      {tracker.steps.map(s => (
        <li key={s.key} className={s.state} aria-current={s.state === 'current' ? 'step' : undefined}>
          <span className="node" aria-hidden="true">
            {s.state === 'done' ? <i className="bi bi-check-lg" /> : s.state === 'current' ? <><i className={`bi bi-${ICON[s.key] ?? 'hourglass-split'}`} /><span className="pulse" /></> : <i className="bi bi-circle" />}
          </span>
          <span className="txt">
            <span className="ttl">{t(`tracker.${s.key}`, s.label)}</span>
            <span className="when">
              {s.state === 'done' ? <><span className="visually-hidden">{t('common.done', 'Done')}: </span><i className="bi bi-check2" aria-hidden="true" /><DateText value={s.at} format="date" /></>
                : s.state === 'current' ? t('tracker.inProgress', 'In progress') : t('tracker.upcoming', 'Not yet')}
            </span>
          </span>
        </li>
      ))}
    </ol>
    </div>
  );
}
