import { LoadingPlaceholder, tokenStore } from '@shared';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api';
import { ErrorState } from '../../components';
import { useAppDispatch } from '../../app/hooks';
import { signedIn } from '@shared';
import { useState } from 'react';

/** Staff open a student's read-only view with `/preview?token=`. The token lives in memory only; every write is refused by the API (plan 11). */
export function PreviewEntryPage() {
  const { t } = useTranslation();
  const token = useSearchParams()[0].get('token');
  const dispatch = useAppDispatch();
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(token ? 'loading' : 'error');
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!token) return;
    tokenStore.set(token);
    void dispatch(authApi.endpoints.me.initiate(undefined, { forceRefetch: true })).then(r => {
      if (r.data) { dispatch(signedIn(r.data)); setState('ready'); } else { setError(r.error); setState('error'); }
    });
  }, [token, dispatch]);

  if (state === 'ready') return <Navigate to="/portal" replace />;
  if (state === 'error') return <div className="container py-5"><ErrorState error={error ?? { status: 401, errorCode: 'UNAUTHORIZED', message: t('preview.badToken', 'This preview link is not valid.') }} /></div>;
  return <div className="container py-5"><LoadingPlaceholder lines={3} /></div>;
}
