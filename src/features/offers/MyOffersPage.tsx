import { EmptyState, type OfferCardDto, Select } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOffersQuery, useSaveOfferMutation, type OfferFilters } from '../../api';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { CardsSkeleton, PageHeader, QueryBoundary } from '../../components';
import { CompareTray } from '../compare/CompareTray';
import { MAX_COMPARE, selectCompare, toggled } from '../compare/compareSlice';
import { OfferCard } from './OfferCard';

export function MyOffersPage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const compared = useAppSelector(selectCompare);
  const [filters, setFilters] = useState<OfferFilters>({ sort: 'forYou' });
  const [tab, setTab] = useState<'DirectAdmission' | 'AdditionalStepRequired'>('DirectAdmission');
  const [notice, setNotice] = useState('');
  const q = useOffersQuery(filters);
  const [saveOffer] = useSaveOfferMutation();

  const set = (patch: Partial<OfferFilters>) => setFilters(f => ({ ...f, ...patch }));
  const toggleCompare = (slug: string) => {
    if (!compared.includes(slug) && compared.length >= MAX_COMPARE) { setNotice(t('compare.max', 'You can compare up to 3 offers. Remove one first.')); return; }
    setNotice(''); dispatch(toggled(slug));
  };

  return (
    <>
      <PageHeader title={t('nav.offers', 'My Offers')} subtitle={t('offers.subtitle', 'Sorting changes the order only. Every offer stays on this page.')} />
      <div className="row g-2 mb-3">
        <div className="col-sm-4"><label className="form-label small mb-1" htmlFor="f-seg">{t('offers.segment', 'Type of college')}</label>
          <Select id="f-seg" className="form-select" value={filters.segment ?? ''} onChange={e => set({ segment: e.target.value || undefined })}>
            <option value="">{t('common.all', 'All')}</option><option value="CommunityCollege">{t('segment.CommunityCollege', 'Community college')}</option><option value="StateUniversity">{t('segment.StateUniversity', 'State university')}</option><option value="UMass">UMass</option>
          </Select></div>
        <div className="col-sm-4"><label className="form-label small mb-1" htmlFor="f-sort">{t('offers.sort', 'Sort by')}</label>
          <Select id="f-sort" className="form-select" value={filters.sort} onChange={e => set({ sort: e.target.value as OfferFilters['sort'] })}>
            <option value="forYou">{t('offers.sortForYou', 'Sorted for you')}</option><option value="cost">{t('offers.sortCost', 'Lowest cost')}</option><option value="name">{t('offers.sortName', 'Name')}</option>
          </Select></div>
        <div className="col-sm-4 d-flex align-items-end"><div className="form-check mb-2"><input className="form-check-input" type="checkbox" id="f-house" checked={!!filters.housing} onChange={e => set({ housing: e.target.checked })} /><label className="form-check-label" htmlFor="f-house">{t('offers.housingOnly', 'Housing available')}</label></div></div>
      </div>
      {notice && <div className="alert alert-warning" role="alert">{notice}</div>}
      <QueryBoundary query={q} skeleton={<CardsSkeleton />}>
        {data => {
          const lists: Record<typeof tab, OfferCardDto[]> = { DirectAdmission: data.items.filter(o => o.offerType === 'DirectAdmission'), AdditionalStepRequired: data.items.filter(o => o.offerType === 'AdditionalStepRequired') };
          const shown = lists[tab];
          return (
            <>
              <ul className="nav nav-tabs mb-3" role="tablist">
                {(['DirectAdmission', 'AdditionalStepRequired'] as const).map(k => (
                  <li className="nav-item" role="presentation" key={k}>
                    <button type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls="offers-panel" className={`nav-link ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
                      {k === 'DirectAdmission' ? t('offers.direct', 'Direct Admission') : t('offers.additional', 'Additional step required')} <span className="badge text-bg-light border">{lists[k].length}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div id="offers-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
                {shown.length === 0 ? <EmptyState icon="mortarboard" message={t('offers.none', 'No offers match these filters.')} /> : (
                  <div className="row g-3">
                    {shown.map(o => (
                      <div className="col-md-6 col-xl-4" key={o.slug}>
                        <OfferCard offer={o} compared={compared.includes(o.slug)} compareDisabled={compared.length >= MAX_COMPARE} onToggleCompare={() => toggleCompare(o.slug)} onToggleSave={() => void saveOffer({ slug: o.slug, isSaved: !o.isSaved })} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          );
        }}
      </QueryBoundary>
      <CompareTray />
    </>
  );
}
