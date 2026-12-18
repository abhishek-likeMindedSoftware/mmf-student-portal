import type { DemoPersonaDto, LoginResponse, MeDto } from '@shared';
import { baseApi } from './baseApi';

export const authApi = baseApi.injectEndpoints({
  endpoints: b => ({
    login: b.mutation<LoginResponse, { userNameOrEmail: string; password: string }>({ query: body => ({ url: '/auth/portal/login', method: 'POST', body }) }),
    logout: b.mutation<object, void>({ query: () => ({ url: '/auth/logout', method: 'POST' }) }),
    /** Trades the console's single-use code for a staff impersonation session (sets the refresh cookie). */
    redeemImpersonation: b.mutation<LoginResponse, string>({ query: code => ({ url: '/auth/portal/impersonation', method: 'POST', body: { code } }) }),
    me: b.query<MeDto, void>({ query: () => ({ url: '/auth/me' }), providesTags: ['Me'] }),
    demoPersonas: b.query<DemoPersonaDto[], void>({ query: () => ({ url: '/auth/demo/personas' }) }),
    demoLogin: b.mutation<LoginResponse, string>({ query: key => ({ url: `/auth/demo/${key}`, method: 'POST' }) }),
  }),
});

export const {
  useLoginMutation, useLogoutMutation, useMeQuery, useDemoPersonasQuery, useDemoLoginMutation, useRedeemImpersonationMutation,
} = authApi;
