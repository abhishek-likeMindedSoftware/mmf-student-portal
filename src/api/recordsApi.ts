import type { DocumentsDto, LetterDto, NewThreadRequest, NotificationDto, NotificationPreferencesDto, Paged, StudentDocumentDto, TaskDto, ThreadDto, ThreadSummaryDto } from '@shared';
import { baseApi } from './baseApi';

export const recordsApi = baseApi.injectEndpoints({
  endpoints: b => ({
    tasks: b.query<TaskDto[], void>({ query: () => ({ url: '/portal/tasks' }), providesTags: ['Tasks'] }),
    welcomeEmailOpened: b.mutation<TaskDto, void>({ query: () => ({ url: '/portal/tasks/welcome-email/done', method: 'POST' }), invalidatesTags: ['Tasks', 'Home', 'NavCounts'] }),
    markTaskDone: b.mutation<TaskDto, string>({ query: id => ({ url: `/portal/tasks/${id}/done`, method: 'POST' }), invalidatesTags: ['Tasks', 'Home', 'NavCounts'] }),

    documents: b.query<DocumentsDto, void>({ query: () => ({ url: '/portal/documents' }), providesTags: ['Documents'] }),
    uploadDocument: b.mutation<StudentDocumentDto, { file: File; requestId?: string }>({
      query: ({ file, requestId }) => {
        const body = new FormData(); body.append('file', file); if (requestId) body.append('requestId', requestId);
        return { url: '/portal/documents', method: 'POST', body };
      },
      invalidatesTags: ['Documents', 'Tasks', 'NavCounts', 'Activity'],
    }),
    deleteDocument: b.mutation<object, string>({ query: id => ({ url: `/portal/documents/${id}`, method: 'DELETE' }), invalidatesTags: ['Documents', 'Tasks', 'NavCounts'] }),

    letters: b.query<LetterDto[], void>({ query: () => ({ url: '/portal/letters' }), providesTags: ['Documents'] }),
    generateLetter: b.mutation<StudentDocumentDto, { code: string; sourceId: string }>({
      query: body => ({ url: '/portal/letters', method: 'POST', body }), invalidatesTags: ['Documents'],
    }),

    threads: b.query<ThreadSummaryDto[], void>({ query: () => ({ url: '/portal/threads' }), providesTags: ['Threads'] }),
    thread: b.query<ThreadDto, string>({ query: id => ({ url: `/portal/threads/${id}` }), providesTags: ['Threads'] }),
    newThread: b.mutation<ThreadDto, NewThreadRequest>({ query: body => ({ url: '/portal/threads', method: 'POST', body }), invalidatesTags: ['Threads'] }),
    postMessage: b.mutation<ThreadDto, { id: string; body: string; documentIds: string[] }>({
      query: ({ id, ...body }) => ({ url: `/portal/threads/${id}/messages`, method: 'POST', body }), invalidatesTags: ['Threads'],
    }),
    markThreadRead: b.mutation<object, string>({ query: id => ({ url: `/portal/threads/${id}/read`, method: 'POST' }), invalidatesTags: ['Threads', 'NavCounts'] }),

    notifications: b.query<Paged<NotificationDto>, number | void>({ query: page => ({ url: '/portal/notifications', params: { page: page ?? 1 } }), providesTags: ['Notifications'] }),
    markNotificationRead: b.mutation<object, string>({ query: id => ({ url: `/portal/notifications/${id}/read`, method: 'POST' }), invalidatesTags: ['Notifications', 'NavCounts'] }),
    markAllNotificationsRead: b.mutation<object, void>({ query: () => ({ url: '/portal/notifications/read-all', method: 'POST' }), invalidatesTags: ['Notifications', 'NavCounts'] }),
    notificationPrefs: b.query<NotificationPreferencesDto, void>({ query: () => ({ url: '/portal/notification-preferences' }), providesTags: ['NotificationPrefs'] }),
    saveNotificationPrefs: b.mutation<NotificationPreferencesDto, NotificationPreferencesDto>({
      query: body => ({ url: '/portal/notification-preferences', method: 'PUT', body }), invalidatesTags: ['NotificationPrefs'],
    }),
  }),
});

export const {
  useTasksQuery, useMarkTaskDoneMutation, useWelcomeEmailOpenedMutation, useDocumentsQuery, useUploadDocumentMutation, useDeleteDocumentMutation, useLettersQuery, useGenerateLetterMutation, useThreadsQuery, useThreadQuery, useNewThreadMutation,
  usePostMessageMutation, useMarkThreadReadMutation, useNotificationsQuery, useMarkNotificationReadMutation, useMarkAllNotificationsReadMutation, useNotificationPrefsQuery, useSaveNotificationPrefsMutation,
} = recordsApi;
