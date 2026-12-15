import { mutate } from '../db';
import { taskDto } from '../mappers';
import { regenerateTasks, sortTasks } from '../rules/tasks';
import { fail, GET, POST } from './kit';

export const taskHandlers = [
  GET('/portal/tasks', ctx => {
    const s = ctx.student();
    return mutate(d => { regenerateTasks(d, s); return sortTasks(d.tasks.filter(t => t.studentId === s.id)).map(t => taskDto(t)); });
  }),
  POST('/portal/tasks/:id/done', ctx => {
    const s = ctx.student();
    return mutate(d => {
      const t = d.tasks.find(x => x.id === ctx.param('id') && x.studentId === s.id) ?? fail(404, 'NOT_FOUND');
      if (t.completionMode === 'System') return fail(400, 'TASK_SYSTEM_COMPLETES');
      t.status = 'Done';
      return taskDto(t);
    });
  }),
];
