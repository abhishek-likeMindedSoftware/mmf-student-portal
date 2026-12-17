import type { ContentBlockDto, LandingDto, Language, SupportDto } from '@shared';
import { baseApi } from './baseApi';

export const publicApi = baseApi.injectEndpoints({
  endpoints: b => ({
    landing: b.query<LandingDto, Language>({ query: lang => ({ url: '/public/landing', params: { lang } }) }),
    support: b.query<SupportDto, void>({ query: () => ({ url: '/public/support' }) }),
    content: b.query<ContentBlockDto, { key: string; lang: Language }>({ query: ({ key, lang }) => ({ url: `/content/${key}`, params: { lang } }) }),
  }),
});

export const { useLandingQuery, useSupportQuery, useContentQuery } = publicApi;
