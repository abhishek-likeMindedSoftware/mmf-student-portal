import { CollegeBanner, EmptyState, spaced, Select } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useInstitutionsQuery, useLookupsQuery, type InstitutionFilters } from '../../api';
import { PageHeader, QueryBoundary } from '../../components';
import { crestClass, initials } from '../offers/initials';
import { CollegeCard } from './CollegeCard';
import { MassMap } from './MassMap';

const REGIONS = ['Western', 'Central', 'Northeast', 'MetroBoston', 'Southeast'];

/** The map and the list share one selection. The list is the accessible way to use this page (plan 11). */
export function ExplorePage() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState<InstitutionFilters>({});
  const [selected, setSelected] = useState<string | null>(null);
  const q = useInstitutionsQuery(filters);
  const interests = useLookupsQuery().data?.interestAreas ?? [];
  const set = (patch: Partial<InstitutionFilters>) => setFilters(f => ({ ...f, ...patch }));

  return (
    <>
      <PageHeader title={t('nav.explore', 'Explore Colleges')} subtitle={t('explore.subtitle', 'Colleges with an offer for you are marked with an orange star.')} />
      <form className="row g-2 mb-3" role="search" onSubmit={e => e.preventDefault()}>
        <div className="col-md-4"><label className="form-label small mb-1" htmlFor="x-q">{t('explore.search', 'Search')}</label><input id="x-q" type="search" className="form-control" value={filters.q ?? ''} onChange={e => set({ q: e.target.value })} /></div>
        <div className="col-6 col-md-2"><label className="form-label small mb-1" htmlFor="x-seg">{t('offers.segment', 'Type of college')}</label>
          <Select id="x-seg" className="form-select" value={filters.segment ?? ''} onChange={e => set({ segment: e.target.value || undefined })}><option value="">{t('common.all', 'All')}</option><option value="CommunityCollege">{t('segment.CommunityCollege', 'Community college')}</option><option value="StateUniversity">{t('segment.StateUniversity', 'State university')}</option><option value="UMass">UMass</option></Select></div>
        <div className="col-6 col-md-2"><label className="form-label small mb-1" htmlFor="x-reg">{t('compare.region', 'Region')}</label>
          <Select id="x-reg" className="form-select" value={filters.region ?? ''} onChange={e => set({ region: e.target.value || undefined })}><option value="">{t('common.all', 'All')}</option>{REGIONS.map(r => <option key={r} value={r}>{spaced(r)}</option>)}</Select></div>
        <div className="col-6 col-md-2"><label className="form-label small mb-1" htmlFor="x-int">{t('prefs.interests', 'Subjects you like')}</label>
          <Select id="x-int" className="form-select" value={filters.interestArea ?? ''} onChange={e => set({ interestArea: e.target.value || undefined })}><option value="">{t('common.all', 'All')}</option>{interests.map(i => <option key={i.code} value={i.code}>{i.label}</option>)}</Select></div>
        <div className="col-6 col-md-2 d-flex align-items-end"><div className="form-check mb-2"><input className="form-check-input" type="checkbox" id="x-house" checked={!!filters.housing} onChange={e => set({ housing: e.target.checked })} /><label className="form-check-label" htmlFor="x-house">{t('offers.housingOnly', 'Housing available')}</label></div></div>
      </form>
      <QueryBoundary query={q} lines={6}>
        {items => {
          const pick = items.find(i => i.slug === selected) ?? null;
          return (
            <div className="row g-3">
              <div className="col-lg-7">
                <div className="mmf-mapwrap">
                  <MassMap items={items} selected={selected} onSelect={setSelected} onClear={() => setSelected(null)} height={600} />
                  {pick && <CollegeCard college={pick} onClose={() => setSelected(null)} />}
                </div>
              </div>
              <div className="col-lg-5">
                {items.length === 0 ? <EmptyState icon="geo-alt" message={t('explore.none', 'No colleges match these filters.')} /> : (
                  <ul className="mmf-collist" aria-label={t('explore.list', 'Colleges')}>
                    {items.map(i => (
                      <li key={i.slug} ref={el => { if (selected === i.slug && el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }} className={selected === i.slug ? 'active' : ''}>
                        <button type="button" aria-pressed={selected === i.slug} onClick={() => setSelected(i.slug)}>
                          <span className="thumb"><CollegeBanner slug={i.slug} segment={i.segment} imageUrl={i.imageUrl} height={56} /><span className={`mmf-crest ${crestClass(i.segment)}`} aria-hidden="true">{initials(i.shortName)}</span></span>
                          <span className="txt"><span className="nm">{i.name}</span><small>{i.city} · {spaced(i.region)}</small></span>
                          {i.hasOffer && <span className="mmf-chip tone-amber"><i className="bi bi-star-fill" aria-hidden="true" />{t('explore.offerShort', 'Offer')}</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          );
        }}
      </QueryBoundary>
    </>
  );
}
