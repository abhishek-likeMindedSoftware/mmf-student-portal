import { signedIn, signedOut, tokenStore, type ApiResponse, type LoginResponse } from '@shared';
import axios from 'axios';
import { useEffect, type ReactNode } from 'react';
import { BrandLockup } from '@shared';
import { env } from '../config/env';
import { SESSION_EXPIRED_EVENT } from '../api';
import { useAppDispatch, useAppSelector } from './hooks';

/** On start, ask the API for a session (the refresh cookie, or the mock's stand-in) before any route renders (plan 7.1). */
export function SessionBootstrap({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(s => s.session.status);

  useEffect(() => {
    let cancelled = false;
    // A staff preview link carries its own token and never refreshes; an impersonation link starts its own session.
    if (window.location.pathname === '/preview' || window.location.pathname === '/impersonate') { dispatch(signedOut()); return; }
    axios.post<ApiResponse<LoginResponse>>(`${env.apiBaseUrl}/auth/refresh`, null, { withCredentials: true })
      .then(r => { if (cancelled) return; const data = r.data.data!; tokenStore.set(data.accessToken); dispatch(signedIn(data.user)); })
      .catch(() => { if (!cancelled) dispatch(signedOut()); });
    return () => { cancelled = true; };
  }, [dispatch]);

  useEffect(() => {
    const onExpired = () => { tokenStore.set(null); dispatch(signedOut()); };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [dispatch]);

  if (status === 'unknown') return <div className="mmf-boot" role="status"><div><BrandLockup size={52} /><span className="ring" aria-hidden="true" /><span className="visually-hidden">Loading</span></div></div>;
  return <>{children}</>;
}
