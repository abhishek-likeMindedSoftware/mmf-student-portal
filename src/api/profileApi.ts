import type { AddressChangeRequest, ClaimFormEvaluationDto, ClaimFormDto, CorrectionRequest, LookupsDto, PreferencesDto, ProfileDto, UpdateContactRequest } from '@shared';
import { baseApi } from './baseApi';

export const profileApi = baseApi.injectEndpoints({
  endpoints: b => ({
    profile: b.query<ProfileDto, void>({ query: () => ({ url: '/portal/profile' }), providesTags: ['Profile'] }),
    updateContact: b.mutation<ProfileDto, UpdateContactRequest>({ query: body => ({ url: '/portal/profile/contact', method: 'PUT', body }), invalidatesTags: ['Profile', 'Me', 'Home'] }),
    changeAddress: b.mutation<ProfileDto, AddressChangeRequest>({ query: body => ({ url: '/portal/profile/address', method: 'POST', body }), invalidatesTags: ['Profile'] }),
    requestCorrection: b.mutation<ProfileDto, CorrectionRequest>({ query: body => ({ url: '/portal/profile/corrections', method: 'POST', body }), invalidatesTags: ['Profile'] }),
    preferences: b.query<PreferencesDto, void>({ query: () => ({ url: '/portal/preferences' }), providesTags: ['Preferences'] }),
    savePreferences: b.mutation<PreferencesDto, PreferencesDto>({ query: body => ({ url: '/portal/preferences', method: 'PUT', body }), invalidatesTags: ['Preferences', 'Profile', 'Offers'] }),
    /** The Student Profile form DHE publishes in the console, with this student's answers. */
    profileForm: b.query<ClaimFormDto, void>({ query: () => ({ url: '/portal/profile/form' }), providesTags: ['ProfileForm'] }),
    evaluateProfileForm: b.mutation<ClaimFormEvaluationDto, { values: Record<string, unknown> }>({
      query: ({ values }) => ({ url: '/portal/profile/form/evaluate', method: 'POST', body: { values } }),
    }),
    /** Saves the answers; with `sectionKey`, only that card's questions are checked and written. */
    saveProfileForm: b.mutation<ClaimFormEvaluationDto, { values: Record<string, unknown>; sectionKey?: string }>({
      query: ({ values, sectionKey }) => ({ url: '/portal/profile/form', method: 'PUT', body: { values, sectionKey } }), invalidatesTags: ['ProfileForm', 'Profile', 'Activity'],
    }),
    lookups: b.query<LookupsDto, void>({ query: () => ({ url: '/portal/lookups' }) }),
  }),
});

export const {
  useProfileQuery, useUpdateContactMutation, useChangeAddressMutation, useRequestCorrectionMutation, usePreferencesQuery, useSavePreferencesMutation, useLookupsQuery, useProfileFormQuery, useEvaluateProfileFormMutation, useSaveProfileFormMutation,
} = profileApi;
