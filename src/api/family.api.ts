import type { ConsentDto, FamilyPlanDto, FamilyStudentDto, GiveConsentRequest, GuardianAccessDto, InviteGuardianRequest, InvitePreviewDto, UpdateGuardianPermissionsRequest } from '@shared';
import { baseApi } from './baseApi';

export const familyApi = baseApi.injectEndpoints({
  endpoints: b => ({
    // Student side
    guardians: b.query<GuardianAccessDto[], void>({ query: () => ({ url: '/portal/guardians' }), providesTags: ['Guardians'] }),
    inviteGuardian: b.mutation<GuardianAccessDto, InviteGuardianRequest>({ query: body => ({ url: '/portal/guardians', method: 'POST', body }), invalidatesTags: ['Guardians'] }),
    updateGuardian: b.mutation<GuardianAccessDto, { id: string } & UpdateGuardianPermissionsRequest>({
      query: ({ id, ...body }) => ({ url: `/portal/guardians/${id}`, method: 'PUT', body }), invalidatesTags: ['Guardians'],
    }),
    resendInvite: b.mutation<GuardianAccessDto, string>({ query: id => ({ url: `/portal/guardians/${id}/resend`, method: 'POST' }), invalidatesTags: ['Guardians'] }),
    revokeGuardian: b.mutation<GuardianAccessDto, string>({ query: id => ({ url: `/portal/guardians/${id}`, method: 'DELETE' }), invalidatesTags: ['Guardians'] }),
    // Guardian side
    invitePreview: b.query<InvitePreviewDto, string>({ query: token => ({ url: `/family/invites/${token}` }) }),
    acceptInvite: b.mutation<FamilyStudentDto, string>({ query: token => ({ url: `/family/invites/${token}/accept`, method: 'POST' }), invalidatesTags: ['Family', 'Me'] }),
    familyStudents: b.query<FamilyStudentDto[], void>({ query: () => ({ url: '/family/students' }), providesTags: ['Family'] }),
    familyPlan: b.query<FamilyPlanDto, string>({ query: id => ({ url: `/family/students/${id}` }), providesTags: ['Family'] }),
    consent: b.query<ConsentDto, string>({ query: n => ({ url: `/family/consents/${n}` }), providesTags: ['Family'] }),
    giveConsent: b.mutation<ConsentDto, { claimNumber: string } & GiveConsentRequest>({
      query: ({ claimNumber, ...body }) => ({ url: `/family/consents/${claimNumber}`, method: 'POST', body }), invalidatesTags: ['Family'],
    }),
  }),
});

export const {
  useGuardiansQuery, useInviteGuardianMutation, useUpdateGuardianMutation, useResendInviteMutation, useRevokeGuardianMutation, useInvitePreviewQuery, useAcceptInviteMutation,
  useFamilyStudentsQuery, useFamilyPlanQuery, useConsentQuery, useGiveConsentMutation,
} = familyApi;
