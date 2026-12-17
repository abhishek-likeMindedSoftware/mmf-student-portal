import type { ChangeSelectionRequest, ClaimDto, ClaimFormDto, ClaimFormEvaluationDto, ClaimEventDto, ClaimReviewDto, ConfirmationDto, EmailPreviewDto, Paged, TrackerDto, WithdrawRequest } from '@shared';
import { baseApi } from './baseApi';

export type ActivityDto = Paged<ClaimEventDto> & { tracker: TrackerDto | null };
const DEPENDENTS = ['Claim', 'Offers', 'Home', 'Activity', 'Tasks', 'NavCounts', 'Documents', 'Notifications'] as const;

export const claimsApi = baseApi.injectEndpoints({
  endpoints: b => ({
    currentClaim: b.query<ClaimDto | null, void>({ query: () => ({ url: '/portal/claims/current' }), providesTags: ['Claim'] }),
    startClaim: b.mutation<ClaimDto, { offerSlug: string; discardDraft?: boolean }>({ query: body => ({ url: '/portal/claims', method: 'POST', body }), invalidatesTags: [...DEPENDENTS] }),
    // The wizard keeps its own form state and autosaves, so a step save does not refetch the whole claim.
    saveStep: b.mutation<ClaimDto, { claimNumber: string; step: 1 | 2 | 3 | 4 | 5; body: object }>({
      query: ({ claimNumber, step, body }) => ({ url: `/portal/claims/${claimNumber}/steps/${step}`, method: 'PUT', body }), invalidatesTags: ['Home', 'Profile'],
    }),
    review: b.query<ClaimReviewDto, string>({ query: n => ({ url: `/portal/claims/${n}/review` }), providesTags: ['Claim'] }),
    submitClaim: b.mutation<ClaimDto, string>({ query: n => ({ url: `/portal/claims/${n}/submit`, method: 'POST' }), invalidatesTags: [...DEPENDENTS] }),
    discardClaim: b.mutation<object, string>({ query: n => ({ url: `/portal/claims/${n}`, method: 'DELETE' }), invalidatesTags: [...DEPENDENTS] }),
    confirmation: b.query<ConfirmationDto, string>({ query: n => ({ url: `/portal/claims/${n}/confirmation` }), providesTags: ['Claim'] }),
    claimEmail: b.query<EmailPreviewDto, string>({ query: n => ({ url: `/portal/claims/${n}/email` }) }),
    withdrawClaim: b.mutation<ClaimDto, { claimNumber: string } & WithdrawRequest>({
      query: ({ claimNumber, ...body }) => ({ url: `/portal/claims/${claimNumber}/withdraw`, method: 'POST', body }), invalidatesTags: [...DEPENDENTS],
    }),
    changeSelection: b.mutation<ClaimDto, { claimNumber: string } & ChangeSelectionRequest>({
      query: ({ claimNumber, ...body }) => ({ url: `/portal/claims/${claimNumber}/change-selection`, method: 'POST', body }), invalidatesTags: [...DEPENDENTS],
    }),
    claimForm: b.query<ClaimFormDto, string>({ query: n => ({ url: `/portal/claims/${n}/form` }), providesTags: ['Claim'] }),
    // Asked while the student types: the server says what shows, what is required and what is wrong. Nothing is saved.
    evaluateClaimForm: b.mutation<ClaimFormEvaluationDto, { claimNumber: string; values: Record<string, unknown> }>({
      query: ({ claimNumber, values }) => ({ url: `/portal/claims/${claimNumber}/form/evaluate`, method: 'POST', body: { values } }),
    }),
    saveClaimForm: b.mutation<ClaimFormEvaluationDto, { claimNumber: string; values: Record<string, unknown> }>({
      query: ({ claimNumber, values }) => ({ url: `/portal/claims/${claimNumber}/form`, method: 'PUT', body: { values } }), invalidatesTags: ['Claim', 'Home'],
    }),
    activity: b.query<ActivityDto, { filter?: string; page?: number }>({ query: p => ({ url: '/portal/activity', params: p }), providesTags: ['Activity', 'Claim'] }),
  }),
});

export const {
  useCurrentClaimQuery, useStartClaimMutation, useSaveStepMutation, useReviewQuery, useSubmitClaimMutation, useDiscardClaimMutation, useConfirmationQuery,
  useClaimEmailQuery, useClaimFormQuery, useEvaluateClaimFormMutation, useSaveClaimFormMutation, useWithdrawClaimMutation, useChangeSelectionMutation, useActivityQuery,
} = claimsApi;
