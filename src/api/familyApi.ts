import type { ConsentDto, ConsentRequestDto, FamilyPlanDto, FamilySessionDto, FamilyStudentDto, GiveConsentRequest, GuardianAccessDto, InviteAndAskConsentRequest, InviteGuardianRequest, UpdateGuardianPermissionsRequest } from '@shared';
import { baseApi } from './baseApi';

export const familyApi = baseApi.injectEndpoints({
  endpoints: b => ({
    // Student side
    guardians: b.query<GuardianAccessDto[], void>({ query: () => ({ url: '/portal/guardians' }), providesTags: ['Guardians'] }),
    inviteGuardian: b.mutation<GuardianAccessDto, InviteGuardianRequest>({ query: body => ({ url: '/portal/guardians', method: 'POST', body }), invalidatesTags: ['Guardians', 'Tasks', 'Home', 'NavCounts'] }),
    updateGuardian: b.mutation<GuardianAccessDto, { id: string } & UpdateGuardianPermissionsRequest>({
      query: ({ id, ...body }) => ({ url: `/portal/guardians/${id}`, method: 'PUT', body }), invalidatesTags: ['Guardians'],
    }),
    resendInvite: b.mutation<GuardianAccessDto, string>({ query: id => ({ url: `/portal/guardians/${id}/resend`, method: 'POST' }), invalidatesTags: ['Guardians'] }),
    revokeGuardian: b.mutation<GuardianAccessDto, string>({ query: id => ({ url: `/portal/guardians/${id}`, method: 'DELETE' }), invalidatesTags: ['Guardians', 'Claim'] }),
    /** Ask a guardian to consent to one claim. The answer carries the secure link, shown once. */
    askConsent: b.mutation<ConsentRequestDto, { claimNumber: string; guardianAccessId: string }>({
      query: ({ claimNumber, guardianAccessId }) => ({ url: `/portal/claims/${claimNumber}/consent-requests`, method: 'POST', body: { guardianAccessId } }),
      invalidatesTags: ['Claim', 'Home'],
    }),
    /** Add a guardian and ask them to consent to one claim; they get one combined email (register, then consent). */
    inviteAndAskConsent: b.mutation<ConsentRequestDto, { claimNumber: string } & InviteAndAskConsentRequest>({
      query: ({ claimNumber, ...body }) => ({ url: `/portal/claims/${claimNumber}/guardian-consent`, method: 'POST', body }),
      invalidatesTags: ['Claim', 'Home', 'Guardians', 'Tasks'],
    }),
    // Guardian side: every call uses the HttpOnly session cookie the secure link started.
    openFamilyLink: b.mutation<FamilySessionDto, string>({ query: token => ({ url: '/family/open', method: 'POST', body: { token } }), invalidatesTags: ['Family'] }),
    familyMe: b.query<FamilySessionDto, void>({ query: () => ({ url: '/family/me' }), providesTags: ['Family'] }),
    familyEnd: b.mutation<object, void>({ query: () => ({ url: '/family/sign-out', method: 'POST' }), invalidatesTags: ['Family'] }),
    familyStudents: b.query<FamilyStudentDto[], void>({ query: () => ({ url: '/family/students' }), providesTags: ['Family'] }),
    familyPlan: b.query<FamilyPlanDto, string>({ query: id => ({ url: `/family/students/${id}` }), providesTags: ['Family'] }),
    consent: b.query<ConsentDto, string>({ query: n => ({ url: `/family/consents/${n}` }), providesTags: ['Family'] }),
    giveConsent: b.mutation<ConsentDto, { claimNumber: string } & GiveConsentRequest>({
      query: ({ claimNumber, ...body }) => ({ url: `/family/consents/${claimNumber}`, method: 'POST', body }), invalidatesTags: ['Family'],
    }),
    declineConsent: b.mutation<ConsentDto, { claimNumber: string; reason?: string }>({
      query: ({ claimNumber, reason }) => ({ url: `/family/consents/${claimNumber}/decline`, method: 'POST', body: { reason } }), invalidatesTags: ['Family'],
    }),
  }),
});

export const {
  useGuardiansQuery, useInviteGuardianMutation, useUpdateGuardianMutation, useResendInviteMutation, useRevokeGuardianMutation, useAskConsentMutation, useInviteAndAskConsentMutation,
  useOpenFamilyLinkMutation, useFamilyMeQuery, useFamilyEndMutation, useFamilyStudentsQuery, useFamilyPlanQuery, useConsentQuery, useGiveConsentMutation, useDeclineConsentMutation,
} = familyApi;
