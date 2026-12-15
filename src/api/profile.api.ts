import type { AddressChangeRequest, CorrectionRequest, LookupsDto, PreferencesDto, ProfileDto, UpdateContactRequest } from '@shared';
import { baseApi } from './baseApi';

export const profileApi = baseApi.injectEndpoints({
  endpoints: b => ({
    profile: b.query<ProfileDto, void>({ query: () => ({ url: '/portal/profile' }), providesTags: ['Profile'] }),
    updateContact: b.mutation<ProfileDto, UpdateContactRequest>({ query: body => ({ url: '/portal/profile/contact', method: 'PUT', body }), invalidatesTags: ['Profile', 'Me', 'Home'] }),
    changeAddress: b.mutation<ProfileDto, AddressChangeRequest>({ query: body => ({ url: '/portal/profile/address', method: 'POST', body }), invalidatesTags: ['Profile'] }),
    requestCorrection: b.mutation<ProfileDto, CorrectionRequest>({ query: body => ({ url: '/portal/profile/corrections', method: 'POST', body }), invalidatesTags: ['Profile'] }),
    preferences: b.query<PreferencesDto, void>({ query: () => ({ url: '/portal/preferences' }), providesTags: ['Preferences'] }),
    savePreferences: b.mutation<PreferencesDto, PreferencesDto>({ query: body => ({ url: '/portal/preferences', method: 'PUT', body }), invalidatesTags: ['Preferences', 'Profile', 'Offers'] }),
    lookups: b.query<LookupsDto, void>({ query: () => ({ url: '/portal/lookups' }) }),
  }),
});

export const {
  useProfileQuery, useUpdateContactMutation, useChangeAddressMutation, useRequestCorrectionMutation, usePreferencesQuery, useSavePreferencesMutation, useLookupsQuery,
} = profileApi;
