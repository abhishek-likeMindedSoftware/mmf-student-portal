import type { FindRecordRequest, FindRecordResponse, IdentityQuestionSetDto, LinkSummaryDto, VerifyIdentityRequest, VerifyIdentityResponse } from '@shared';
import { baseApi } from './baseApi';

export const linkingApi = baseApi.injectEndpoints({
  endpoints: b => ({
    findRecord: b.mutation<FindRecordResponse, FindRecordRequest>({ query: body => ({ url: '/portal/link/find', method: 'POST', body }) }),
    identityQuestions: b.mutation<IdentityQuestionSetDto, void>({ query: () => ({ url: '/portal/link/questions', method: 'POST' }) }),
    verifyIdentity: b.mutation<VerifyIdentityResponse, VerifyIdentityRequest>({
      query: body => ({ url: '/portal/link/verify', method: 'POST', body }),
      invalidatesTags: ['Me', 'Offers', 'Home'],
    }),
    linkSummary: b.query<LinkSummaryDto, void>({ query: () => ({ url: '/portal/link/summary' }) }),
  }),
});

export const { useFindRecordMutation, useIdentityQuestionsMutation, useVerifyIdentityMutation, useLinkSummaryQuery } = linkingApi;
