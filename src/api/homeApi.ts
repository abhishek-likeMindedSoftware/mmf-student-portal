import type { HomeDto, NavCountsDto, WelcomeDto } from '@shared';
import { baseApi } from './baseApi';

export const homeApi = baseApi.injectEndpoints({
  endpoints: b => ({
    home: b.query<HomeDto, void>({ query: () => ({ url: '/portal/home' }), providesTags: ['Home'] }),
    navCounts: b.query<NavCountsDto, void>({ query: () => ({ url: '/portal/nav-counts' }), providesTags: ['NavCounts'] }),
    welcome: b.query<WelcomeDto, void>({ query: () => ({ url: '/portal/welcome' }) }),
    setOnboardingStep: b.mutation<object, 1 | 2 | 3>({ query: step => ({ url: '/portal/onboarding', method: 'PUT', body: { step } }) }),
    skipOnboarding: b.mutation<object, void>({ query: () => ({ url: '/portal/onboarding/skip', method: 'POST' }), invalidatesTags: ['Me', 'Home'] }),
    completeOnboarding: b.mutation<object, void>({ query: () => ({ url: '/portal/onboarding/complete', method: 'POST' }), invalidatesTags: ['Me', 'Home'] }),
  }),
});

export const { useHomeQuery, useNavCountsQuery, useWelcomeQuery, useSetOnboardingStepMutation, useSkipOnboardingMutation, useCompleteOnboardingMutation } = homeApi;
