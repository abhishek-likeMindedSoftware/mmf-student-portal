import { DateText } from '@shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { TaskDto } from '@shared';
import { useMarkTaskDoneMutation } from '../../api';

/** One checklist item. System tasks complete on their own and have no checkbox; overdue ones show red with an icon (plan 11). */
export function TaskRow({ task }: { task: TaskDto }) {
  const { t } = useTranslation();
  const [markDone, { isLoading }] = useMarkTaskDoneMutation();
  const done = task.status === 'Done';
  const soon = !done && !task.isOverdue && !!task.dueDate && new Date(task.dueDate).getTime() - Date.now() < 14 * 864e5;
  return (
    <li className={`list-group-item mmf-task d-flex gap-3 align-items-start ${done ? 'done' : task.isOverdue ? 'overdue' : soon ? 'soon' : ''}`}>
      {task.completionMode === 'Student' ? (
        <input className="form-check-input mt-1 flex-shrink-0" type="checkbox" checked={done} disabled={done || isLoading} aria-label={t('checklist.markDone', 'Mark "{{title}}" as done', { title: task.title })} onChange={() => void markDone(task.id)} style={{ width: 22, height: 22 }} />
      ) : (
        <i style={done ? { color: 'var(--tone-green)' } : undefined} className={`bi ${done ? 'bi-check-circle-fill' : 'bi-circle'} fs-5`} aria-hidden="true" />
      )}
      <div className="flex-grow-1">
        <div className={done ? 'text-decoration-line-through text-secondary' : 'fw-semibold'}>
          {task.linkUrl && !done ? <Link to={task.linkUrl} className="text-decoration-none">{task.title}</Link> : task.title}
        </div>
        <div className="small text-secondary d-flex flex-wrap gap-2">
          {task.institutionShortName && <span>{task.institutionShortName}</span>}
          {task.dueDate && (
            <span className={`mmf-chip ${task.isOverdue && !done ? 'tone-red' : soon ? 'tone-amber' : done ? 'tone-green' : 'tone-blue'}`}>
              <i className={`bi ${task.isOverdue && !done ? 'bi-exclamation-triangle-fill' : 'bi-calendar-event'}`} aria-hidden="true" />
              {task.isOverdue && !done ? t('checklist.overdue', 'Overdue') : t('checklist.due', 'Due')} <DateText value={task.dueDate} format="date" />
            </span>
          )}
          {task.completionMode === 'System' && !done && <span>{t('checklist.auto', 'Completes automatically')}</span>}
        </div>
      </div>
      {done && <span className="visually-hidden">{t('common.done', 'Done')}</span>}
    </li>
  );
}
