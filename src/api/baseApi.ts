import { axiosBaseQuery } from '@shared';
import { createApi } from '@reduxjs/toolkit/query/react';
import { apiClient } from './apiClient';

export const TAGS = ['Me', 'Home', 'NavCounts', 'Profile', 'ProfileForm', 'Preferences', 'Offers', 'Claim', 'Activity', 'Tasks', 'Documents', 'Threads', 'Notifications', 'NotificationPrefs', 'Guardians', 'Family', 'Plan'] as const;

/** The one RTK Query API. Each feature adds its endpoints with `baseApi.injectEndpoints` (see the other files in this folder). */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: axiosBaseQuery(apiClient),
  tagTypes: [...TAGS],
  endpoints: () => ({}),
});
