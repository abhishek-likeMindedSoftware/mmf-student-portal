import { DateText, EmptyState, MoneyText, spaced, type OfferCardDto, type OfferDetailDto } from '@shared';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { useCompareQuery, useOffersQuery } from '../../api';
import { useAppDispatch } from '../../app/hooks';
import { MAX_COMPARE, replaced } from '../compare/compareSlice';
import { PageHeader, QueryBoundary } from '../../components';
import { crestClass, initials } from './initials';
import { ClaimButton } from '../claim/ClaimButton';

interface Row { key: string; label: string; cell: (o: OfferDetailDto) => ReactNode; strong?: boolean; kind?: 'total' | 'grants' | 'net' }
interface Group { key: string; title: string; icon: string; rows: Row[] }

/** Pick another college to put in the comparison. */
function AddCollege({ options, onAdd }: { options: OfferCardDto[]; onAdd: (slug: string) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="mmf-cmp-add" ref={box}>
      <button type="button" className="btn btn-outline-primary btn-sm" aria-expanded={open} aria-haspopup="listbox" onClick={() => setOpen(o => !o)} disabled={options.length === 0}>
        <i className="bi bi-plus-lg me-1" aria-hidden="true" />{t('compare.add', 'Add a college')}
      </button>
      {open && (
        <ul className="menu" role="listbox" aria-label={t('compare.addList', 'Colleges you can add')}>
          {options.map(o => (
            <li key={o.slug} role="option" aria-selected="false">
              <button type="button" onClick={() => { onAdd(o.slug); setOpen(false); }}>
                <span className={`mmf-crest ${crestClass(o.institution.segment)}`} aria-hidden="true">{initials(o.institution.shortName)}</span>
                <span className="nm"><strong>{o.institution.name}</strong><small>{o.institution.city} · <MoneyText amount={o.estimatedNetCost} /></small></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Up to three offers side by side. The lowest net cost (all ties) is highlighted; row labels stay pinned when the table scrolls on phones. */
export function ComparePage() {
  const { t } = useTranslation();
  const slugs = (useSearchParams()[0].get('o') ?? '').split(',').filter(Boolean).slice(0, 3);
  const [, setParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const q = useCompareQuery(slugs, { skip: slugs.length < 2 });
  const all = useOffersQuery({}).data?.items ?? [];
  const setSlugs = (next: string[]) => { setParams(next.length ? { o: next.join(',') } : {}, { replace: true }); dispatch(replaced(next)); };
  const candidates = all.filter(o => !slugs.includes(o.slug));

  const money = (n: number | null) => (n === null ? '—' : <MoneyText amount={n} />);
  const groups: Group[] = [
    { key: 'about', title: t('compare.about', 'About the college'), icon: 'building', rows: [
      { key: 'credential', label: t('compare.credential', 'Credential'), cell: o => o.credential ?? '—' },
      { key: 'term', label: t('compare.term', 'Starts'), cell: o => <DateText value={o.term.startDate} format="date" /> },
      { key: 'housing', label: t('compare.housing', 'Housing available'), cell: o => (o.institution.housingAvailable
        ? <span className="mmf-yes"><i className="bi bi-check-circle-fill" aria-hidden="true" /> {t('common.yes', 'Yes')}</span>
        : <span className="mmf-no"><i className="bi bi-dash-circle" aria-hidden="true" /> {t('common.no', 'No')}</span>) },
      { key: 'deadline', label: t('compare.deadline', 'Claim by'), cell: o => <DateText value={o.term.claimDeadlineAt} format="date" /> },
    ] },
    { key: 'costs', title: t('compare.costs', 'What it may cost per year'), icon: 'receipt', rows: [
      { key: 'tuition', label: t('cost.tuition', 'Tuition'), cell: o => money(o.costs.tuition) },
      { key: 'fees', label: t('cost.fees', 'Mandatory fees'), cell: o => money(o.costs.mandatoryFees) },
      { key: 'housingCost', label: t('cost.housing', 'Housing'), cell: o => money(o.costs.housing) },
      { key: 'meals', label: t('cost.meals', 'Meals'), cell: o => money(o.costs.meals) },
      { key: 'books', label: t('cost.books', 'Books and supplies'), cell: o => money(o.costs.booksAndSupplies) },
      { key: 'other', label: t('compare.other', 'Transportation and personal'), cell: o => money(o.costs.transportation + o.costs.personal) },
      { key: 'total', label: t('cost.total', 'Total cost'), cell: o => money(o.costs.totalCost), strong: true, kind: 'total' },
    ] },
    { key: 'after', title: t('compare.after', 'After grants'), icon: 'piggy-bank', rows: [
      { key: 'grants', label: t('cost.grants', 'Total grants'), cell: o => <>−<MoneyText amount={o.costs.totalGrants} /></>, strong: true, kind: 'grants' },
      { key: 'net', label: t('cost.net', 'Estimated net cost'), cell: o => <MoneyText amount={o.costs.estimatedNetCost} label="sample figure" />, strong: true, kind: 'net' },
    ] },
  ];

  return (
    <>
      <PageHeader title={t('nav.compare', 'Compare')} subtitle={t('compare.sub', 'Your offers side by side. The college with the lowest estimated net cost is marked in green.')} breadcrumbs={[{ label: t('nav.offers', 'My Offers'), to: '/portal/offers' }, { label: t('nav.compare', 'Compare') }]} />
      <div className="mmf-cmp-bar" role="group" aria-label={t('compare.selection', 'Colleges in this comparison')}>
        <span className="lbl">{t('compare.comparing', 'Comparing')}</span>
        {slugs.map(sl => {
          const o = all.find(x => x.slug === sl);
          return (
            <span className="chipx" key={sl}>
              <span className={`mmf-crest ${crestClass(o?.institution.segment ?? '')}`} aria-hidden="true">{initials(o?.institution.shortName ?? sl)}</span>
              <span className="nm">{o?.institution.shortName ?? sl}</span>
              <button type="button" aria-label={t('compare.remove', 'Remove {{name}}', { name: o?.institution.shortName ?? sl })} disabled={slugs.length <= 2} title={slugs.length <= 2 ? t('compare.needTwo', 'Pick at least two') : undefined} onClick={() => setSlugs(slugs.filter(x => x !== sl))}><i className="bi bi-x-lg" aria-hidden="true" /></button>
            </span>
          );
        })}
        {slugs.length < MAX_COMPARE && <AddCollege options={candidates} onAdd={sl => setSlugs([...slugs, sl])} />}
        {slugs.length >= MAX_COMPARE && <span className="hint">{t('compare.max', 'You can compare up to three colleges.')}</span>}
      </div>
      {slugs.length < 2 ? (
        <EmptyState icon="columns-gap" message={t('compare.pick', 'Pick two or three offers to compare.')} action={<Link to="/portal/offers" className="btn btn-primary">{t('nav.offers', 'My Offers')}</Link>} />
      ) : (
        <QueryBoundary query={q} lines={8}>
          {data => {
            const lowest = new Set(data.lowestSlugs);
            const minNet = Math.min(...data.columns.map(o => o.costs.estimatedNetCost));
            const maxNet = Math.max(...data.columns.map(o => o.costs.estimatedNetCost), 1);
            const maxTotal = Math.max(...data.columns.map(o => o.costs.totalCost), 1);
            return (
              <div className="mmf-cmp-wrap">
                <table className="mmf-cmp" style={{ ['--cols' as string]: data.columns.length }}>
                  <caption className="visually-hidden">{t('compare.caption', 'Offers side by side')}</caption>
                  <thead>
                    <tr>
                      <td className="mmf-pin" />
                      {data.columns.map(o => (
                        <th scope="col" key={o.slug} className={lowest.has(o.slug) ? 'best' : ''}>
                          <span className="mmf-chipslot">
                            {lowest.has(o.slug)
                              ? <span className="mmf-best"><i className="bi bi-trophy-fill" aria-hidden="true" /> {t('compare.lowest', 'Lowest net cost')}</span>
                              : <span className="mmf-delta">+<MoneyText amount={o.costs.estimatedNetCost - minNet} /> {t('compare.vsLowest', 'vs lowest')}</span>}
                            <button type="button" className="mmf-cmp-x" aria-label={t('compare.remove', 'Remove {{name}}', { name: o.institution.shortName })} disabled={data.columns.length <= 2} title={data.columns.length <= 2 ? t('compare.needTwo', 'Pick at least two') : undefined} onClick={() => setSlugs(slugs.filter(x => x !== o.slug))}><i className="bi bi-x-lg" aria-hidden="true" /></button>
                          </span>
                          <span className={`mmf-crest ${crestClass(o.institution.segment)}`} aria-hidden="true">{initials(o.institution.shortName)}</span>
                          <Link to={`/portal/offers/${o.slug}`} className="name">{o.institution.shortName}</Link>
                          <span className="meta">{t(`segment.${o.institution.segment}`, spaced(o.institution.segment))} · {spaced(o.institution.region)}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  {groups.map(g => (
                    <tbody key={g.key}>
                      <tr className="grp"><th scope="colgroup" colSpan={data.columns.length + 1}><i className={`bi bi-${g.icon}`} aria-hidden="true" /> {g.title}</th></tr>
                      {g.rows.map(r => (
                        <tr key={r.key} className={r.kind ?? ''}>
                          <th scope="row" className="mmf-pin">{r.label}</th>
                          {data.columns.map(o => {
                            const best = r.kind === 'net' && lowest.has(o.slug);
                            return (
                              <td key={o.slug} className={`${r.strong ? 'strong' : ''} ${best ? 'best' : ''}`}>
                                {r.cell(o)}
                                {r.kind === 'total' && <span className="mmf-meter" aria-hidden="true"><span style={{ width: `${(o.costs.totalCost / maxTotal) * 100}%` }} /></span>}
                                {r.kind === 'net' && <span className={`mmf-meter ${best ? 'good' : ''}`} aria-hidden="true"><span style={{ width: `${(o.costs.estimatedNetCost / maxNet) * 100}%` }} /></span>}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  ))}
                  <tfoot>
                    <tr><th scope="row" className="mmf-pin"><span className="visually-hidden">{t('compare.actions', 'Actions')}</span></th>{data.columns.map(o => <td key={o.slug}><ClaimButton offer={o} block compact /></td>)}</tr>
                  </tfoot>
                </table>
              </div>
            );
          }}
        </QueryBoundary>
      )}
    </>
  );
}
