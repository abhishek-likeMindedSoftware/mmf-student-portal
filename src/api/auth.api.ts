import type { DemoPersonaDto, LoginResponse, MeDto } from '@shared';
import { baseApi } from './baseApi';

export const authApi = baseApi.injectEndpoints({
  endpoints: b => ({
    guardianSignIn: b.mutation<LoginResponse, string>({ query: inviteToken => ({ url: '/auth/family/mymassgov', method: 'POST', body: { inviteToken } }) }),
    logout: b.mutation<object, void>({ query: () => ({ url: '/auth/logout', method: 'POST' }) }),
    me: b.query<MeDto, void>({ query: () => ({ url: '/auth/me' }), providesTags: ['Me'] }),
    demoPersonas: b.query<DemoPersonaDto[], void>({ query: () => ({ url: '/auth/demo/personas' }) }),
    demoLogin: b.mutation<LoginResponse, string>({ query: key => ({ url: `/auth/demo/${key}`, method: 'POST' }) }),
  }),
});

export const {
  useGuardianSignInMutation,
  useLogoutMutation, useMeQuery, useDemoPersonasQuery, useDemoLoginMutation,
} = authApi;
