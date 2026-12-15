import { LoadingPlaceholder } from '@shared';
import type { ReactNode } from 'react';
import { ErrorState } from './ErrorState';

interface QueryLike<T> { data?: T; error?: unknown; isLoading: boolean; isError: boolean; refetch: () => unknown }

/** One place that handles loading and error for a query, so every page shows the same states (plan 11). */
export function QueryBoundary<T>({ query, lines = 3, skeleton, children }: { query: QueryLike<T>; lines?: number; skeleton?: ReactNode; children: (data: T) => ReactNode }) {
  if (query.isLoading) return <>{skeleton ?? <LoadingPlaceholder lines={lines} />}</>;
  if (query.isError || query.data === undefined) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return <>{children(query.data)}</>;
}
