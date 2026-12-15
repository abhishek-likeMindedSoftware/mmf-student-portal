import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useOffersQuery } from '../../api';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { crestClass, initials } from '../offers/initials';
import { cleared, MAX_COMPARE, selectCompare, toggled } from './compareSlice';

/** A floating bar while offers are picked: one slot per college (up to three) and a Compare button that needs two. */
export function CompareTray() {
  const { t } = useTranslation();
  const slugs = useAppSelector(selectCompare);
  const dispatch = useAppDispatch();
  const offers = useOffersQuery({}).data?.items ?? [];
  if (slugs.length === 0) return null;
  const ready = slugs.length >= 2;
  return (
    <div className="mmf-tray" role="region" aria-label={t('compare.tray', 'Offers to compare')}>
      <div className="mmf-tray-slots">
        {Array.from({ length: MAX_COMPARE }).map((_, n) => {
          const slug = slugs[n]; const o = offers.find(x => x.slug === slug);
          return slug ? (
            <span className="slot filled" key={slug}>
              <span className={`mmf-crest ${crestClass(o?.institution.segment ?? '')}`} aria-hidden="true">{initials(o?.institution.shortName ?? slug)}</span>
              <span className="nm">{o?.institution.shortName ?? slug}</span>
              <button type="button" aria-label={t('compare.remove', 'Remove {{name}}', { name: o?.institution.shortName ?? slug })} onClick={() => dispatch(toggled(slug))}><i className="bi bi-x-lg" aria-hidden="true" /></button>
            </span>
          ) : <span className="slot empty" key={`e${n}`} aria-hidden="true"><i className="bi bi-plus-lg" /> {t('compare.add', 'Add a college')}</span>;
        })}
      </div>
      <div className="mmf-tray-actions">
        <span className="count" aria-live="polite">{t('compare.selected', '{{count}} of 3 selected', { count: slugs.length })}</span>
        <button type="button" className="btn btn-link" onClick={() => dispatch(cleared())}>{t('compare.clear', 'Clear')}</button>
        {ready ? <Link className="btn btn-primary" to={`/portal/compare?o=${slugs.join(',')}`}><i className="bi bi-columns-gap me-2" aria-hidden="true" />{t('compare.go', 'Compare')}</Link>
          : <button type="button" className="btn btn-primary" disabled title={t('compare.needTwo', 'Pick at least two')}><i className="bi bi-columns-gap me-2" aria-hidden="true" />{t('compare.go', 'Compare')}</button>}
      </div>
    </div>
  );
}
