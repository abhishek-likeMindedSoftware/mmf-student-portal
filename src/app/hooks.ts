import { returnToSaved, selectSession, signedIn, signedOut, tokenStore, type LoginResponse, type MeDto } from '@shared';
import { useCallback } from 'react';
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux';
import { authApi, baseApi } from '../api';
import type { AppDispatch, RootState } from './store';

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

/** Where a signed-in user lands (plan 7.3). */
export function landingPathFor(me: MeDto): string {
  const isStudent = me.roles.includes('Student');
  if (me.roles.includes('Guardian') && !isStudent) return '/family';
  const s = me.student;
  if (!s || s.linkStatus === 'NotLinked') return '/link';
  if (s.linkStatus === 'Locked') return '/link/locked';
  if (!s.onboardingCompleted && !s.onboardingSkipped) return '/portal/welcome';
  return '/portal';
}

export const isLinked = (me: MeDto | null): boolean => me?.student?.linkStatus === 'LinkedByVerification' || me?.student?.linkStatus === 'LinkedByDhe';

export function useAuth() {
  const dispatch = useAppDispatch();
  const session = useAppSelector(selectSession);
  const startSession = useCallback((res: LoginResponse) => { tokenStore.set(res.accessToken); dispatch(signedIn(res.user)); return res.user; }, [dispatch]);
  const refreshMe = useCallback(async (): Promise<MeDto | null> => {
    const r = await dispatch(authApi.endpoints.me.initiate(undefined, { forceRefetch: true }));
    if (r.data) dispatch(signedIn(r.data));
    return r.data ?? null;
  }, [dispatch]);
  const endSession = useCallback(() => { tokenStore.set(null); dispatch(signedOut()); dispatch(baseApi.util.resetApiState()); }, [dispatch]);
  const setReturnTo = useCallback((path: string | null) => dispatch(returnToSaved(path)), [dispatch]);
  return { ...session, isPreview: !!session.user?.isPreview, startSession, refreshMe, endSession, setReturnTo };
}
