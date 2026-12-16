import type { LoginResponse } from '@shared';
import { baseApi } from './baseApi';

export interface InvitationPreview {
  firstName: string;
  emailMasked: string;
  expiresAt: string;
}

export const invitationsApi = baseApi.injectEndpoints({
  endpoints: b => ({
    // A POST so the token stays out of server logs; it changes nothing, so it is a query.
    invitationPreview: b.query<InvitationPreview, string>({ query: token => ({ url: '/auth/portal/invitations/preview', method: 'POST', body: { token } }) }),
    acceptInvitation: b.mutation<LoginResponse, { token: string; dateOfBirth: string; password: string }>({ query: body => ({ url: '/auth/portal/invitations/accept', method: 'POST', body }) }),
  }),
});

export const { useInvitationPreviewQuery, useAcceptInvitationMutation } = invitationsApi;
