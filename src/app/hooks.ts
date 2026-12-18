import { returnToSaved, selectSession, signedIn, signedOut, tokenStore, type ApiResponse, type LoginResponse, type MeDto } from '@shared';
import axios from 'axios';
import { useCallback } from 'react';
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { authApi, baseApi } from '../api';
import type { AppDispatch, RootState } from './store';
import { env } from '../config/env';
import { paths } from './paths';

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

/** Where a signed-in user lands (plan 7.3). */
export function landingPathFor(me: MeDto): string {
  const isStudent = me.roles.includes('Student');
  if (me.roles.includes('Guardian') && !isStudent) return paths.family;
  const s = me.student;
  if (!s || s.linkStatus === 'NotLinked') return paths.link;
  if (s.linkStatus === 'Locked') return paths.linkLocked;
  if (!s.onboardingCompleted && !s.onboardingSkipped) return paths.welcome;
  return paths.portal;
}

export const isLinked = (me: MeDto | null): boolean => me?.student?.linkStatus === 'LinkedByVerification' || me?.student?.linkStatus === 'LinkedByDhe';

export function useAuth() {
  const dispatch = useAppDispatch();
  const session = useAppSelector(selectSession);
  const startSession = useCallback((res: LoginResponse) => { tokenStore.set(res.accessToken); dispatch(signedIn(res.user)); return res.user; }, [dispatch]);
  const refreshMe = useCallback(async (): Promise<MeDto | null> => {
    // The linking result lives in the token (student id), so take a fresh token with the refresh cookie first.
    try {
      const t = await axios.post<ApiResponse<LoginResponse>>(`${env.apiBaseUrl}/auth/refresh`, null, { withCredentials: true });
      const data = t.data.data;
      if (data) { tokenStore.set(data.accessToken); dispatch(baseApi.util.invalidateTags(['Me'])); dispatch(signedIn(data.user)); return data.user; }
    } catch { /* fall back to asking /auth/me with the current token */ }
    const r = await dispatch(authApi.endpoints.me.initiate(undefined, { forceRefetch: true }));
    if (r.data) dispatch(signedIn(r.data));
    return r.data ?? null;
  }, [dispatch]);
  const endSession = useCallback(() => { tokenStore.set(null); dispatch(signedOut()); dispatch(baseApi.util.resetApiState()); }, [dispatch]);
  const setReturnTo = useCallback((path: string | null) => dispatch(returnToSaved(path)), [dispatch]);
  return {
    ...session,
    isPreview: !!session.user?.isPreview,
    impersonation: session.user?.impersonation ?? null,
    isImpersonating: !!session.user?.impersonation,
    startSession, refreshMe, endSession, setReturnTo,
  };
}

/**
 * Ends a staff impersonation session: the API revokes it (and clears the refresh cookie), the portal forgets it, and
 * the tab the console opened closes. When the browser keeps the tab open, it shows the sign-in page.
 */
export function useEndImpersonation() {
  const [logout, { isLoading }] = authApi.useLogoutMutation();
  const { endSession } = useAuth();
  const nav = useNavigate();
  const end = useCallback(async () => {
    await logout();
    endSession();
    window.close();
    nav(paths.login, { replace: true });
  }, [logout, endSession, nav]);
  return { end, ending: isLoading };
}
