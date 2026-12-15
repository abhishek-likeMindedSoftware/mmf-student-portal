import { skipToken } from '@reduxjs/toolkit/query';
import { useLocation } from 'react-router-dom';
import { useDocumentsQuery, useHomeQuery, useLookupsQuery, useMeQuery, useOfferQuery, useOffersQuery, usePreferencesQuery, useSupportQuery, useTasksQuery } from '../../api';
import { rankOffers, type AssistantContext } from './engine';

/** Everything the assistant may read, gathered from the same queries the pages use (so nothing extra is fetched twice). */
export function useAssistantContext(enabled: boolean): AssistantContext | null {
  const { pathname } = useLocation();
  const home = useHomeQuery().data;
  const offers = useOffersQuery({}).data?.items ?? [];
  const prefs = usePreferencesQuery().data ?? null;
  const lookups = useLookupsQuery().data;
  const me = useMeQuery().data;
  const docs = useDocumentsQuery().data;
  const tasks = useTasksQuery().data;
  const support = useSupportQuery().data;
  const priorityLabels = Object.fromEntries((lookups?.priorities ?? []).map(p => [p.code, p.label]));

  const topSlug = rankOffers({ offers, prefs }, (_k, d) => d)[0]?.offer.slug;
  const best = useOfferQuery(enabled && topSlug ? topSlug : skipToken).data ?? null;

  if (!home) return null;
  return {
    name: me?.displayName ?? home.displayName,
    path: pathname,
    daysLeft: home.daysLeft,
    claimDeadline: home.term.claimDeadlineAt,
    changeDeadline: home.term.changeSelectionDeadlineAt,
    nextStep: home.nextStep,
    claim: home.claim,
    offers,
    prefs,
    priorityLabels,
    best,
    isUnder18: me?.student?.isUnder18 ?? null,
    openRequests: docs?.requested.filter(r => r.status === 'Requested' || r.status === 'Returned').length ?? 0,
    openTasks: (tasks ?? home.tasks).filter(i => i.status !== 'Done'),
    maxMegabytes: docs?.rules.maxMegabytes ?? 10,
    support: support ? { email: support.supportEmail, phone: support.supportPhone } : null,
  };
}
