import type { CompareDto, InstitutionMapItemDto, InstitutionProfileDto, OfferDetailDto, OfferListDto, PlanDto, PlanInputs } from '@shared';
import { baseApi } from './baseApi';

export interface OfferFilters { type?: string; segment?: string; housing?: boolean; sort?: 'forYou' | 'cost' | 'name' }
export interface InstitutionFilters { segment?: string; region?: string; housing?: boolean; interestArea?: string; q?: string }
const clean = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== false));

export const offersApi = baseApi.injectEndpoints({
  endpoints: b => ({
    offers: b.query<OfferListDto, OfferFilters>({ query: f => ({ url: '/portal/offers', params: clean(f) }), providesTags: ['Offers'] }),
    offer: b.query<OfferDetailDto, string>({ query: slug => ({ url: `/portal/offers/${slug}` }), providesTags: ['Offers', 'Claim'] }),
    saveOffer: b.mutation<{ isSaved: boolean }, { slug: string; isSaved: boolean }>({ query: ({ slug, isSaved }) => ({ url: `/portal/offers/${slug}/saved`, method: 'PUT', body: { isSaved } }), invalidatesTags: ['Offers', 'Activity'] }),
    saveNote: b.mutation<{ note: string | null }, { slug: string; note: string }>({ query: ({ slug, note }) => ({ url: `/portal/offers/${slug}/note`, method: 'PUT', body: { note } }) }),
    askQuestion: b.mutation<{ threadId: string }, { slug: string; subject: string; body: string }>({
      query: ({ slug, ...body }) => ({ url: `/portal/offers/${slug}/questions`, method: 'POST', body }), invalidatesTags: ['Threads', 'NavCounts'],
    }),
    compare: b.query<CompareDto, string[]>({ query: slugs => ({ url: '/portal/compare', params: { o: slugs.join(',') } }), providesTags: ['Offers', 'Claim'] }),
    institutions: b.query<InstitutionMapItemDto[], InstitutionFilters>({ query: f => ({ url: '/portal/institutions', params: clean(f) }) }),
    institution: b.query<InstitutionProfileDto, string>({ query: slug => ({ url: `/portal/institutions/${slug}` }) }),
    plan: b.query<PlanDto, string>({ query: slug => ({ url: `/portal/plans/${slug}` }), providesTags: ['Plan'] }),
    savePlan: b.mutation<PlanDto, { slug: string; inputs: PlanInputs }>({ query: ({ slug, inputs }) => ({ url: `/portal/plans/${slug}`, method: 'PUT', body: inputs }) }),
  }),
});

export const {
  useOffersQuery, useOfferQuery, useSaveOfferMutation, useSaveNoteMutation, useAskQuestionMutation, useCompareQuery, useInstitutionsQuery, useInstitutionQuery, usePlanQuery, useSavePlanMutation,
} = offersApi;
