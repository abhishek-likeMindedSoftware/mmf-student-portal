import { CollegeBanner, DateText, MoneyText, spaced, StatusBadge, type OfferCardDto } from '@shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useOfferQuery } from '../../api';
import { crestClass, initials } from '../offers/initials';

/** The planner's college chooser: every offer as a selectable card, then the full picture of the one chosen. */
export function CollegePicker({ offers, active, onPick }: { offers: OfferCardDto[]; active: string; onPick: (slug: string) => void }) {
  const { t } = useTranslation();
  const detail = useOfferQuery(active).data;
  const current = offers.find(o => o.slug === active) ?? offers[0];
  const lowest = Math.min(...offers.map(o => o.estimatedNetCost));
  const i = current.institution;

  return (
    <section className="mmf-pl-pick" aria-label={t('planner.offer', 'Offer')}>
      <div className="mmf-pl-cards" role="radiogroup" aria-label={t('planner.choose', 'Choose a college to plan')}>
        {offers.map(o => (
          <button key={o.slug} type="button" role="radio" aria-checked={o.slug === active} className={`mmf-pl-card ${o.slug === active ? 'on' : ''}`} onClick={() => onPick(o.slug)}>
            <span className={`mmf-crest ${crestClass(o.institution.segment)}`} aria-hidden="true">{initials(o.institution.shortName)}</span>
            <span className="txt">
              <strong>{o.institution.shortName}</strong>
              <span className="sub">{t(`segment.${o.institution.segment}`, spaced(o.institution.segment))}</span>
              <span className="net"><MoneyText amount={o.estimatedNetCost} />{o.estimatedNetCost === lowest && <em><i className="bi bi-trophy-fill" aria-hidden="true" /> {t('planner.lowest', 'Lowest')}</em>}</span>
            </span>
            {o.slug === active && <i className="bi bi-check-circle-fill tick" aria-hidden="true" />}
          </button>
        ))}
      </div>

      <div className="mmf-pl-detail" key={active}>
        <div className="pic"><CollegeBanner slug={i.slug} segment={i.segment} imageUrl={i.imageUrl} height={150} /></div>
        <div className="body">
          <div className="head">
            <div>
              <h2>{i.name}</h2>
              <p>{i.city} · {t(`segment.${i.segment}`, spaced(i.segment))} · {spaced(i.region)}</p>
            </div>
            <StatusBadge status={current.status} />
          </div>
          <dl className="facts">
            <div><dt>{t('planner.program', 'Program')}</dt><dd>{current.programName ?? '—'}</dd></div>
            <div><dt>{t('compare.credential', 'Credential')}</dt><dd>{detail?.credential ?? '—'}</dd></div>
            <div><dt>{t('compare.term', 'Starts')}</dt><dd>{detail ? <DateText value={detail.term.startDate} format="date" /> : '—'}</dd></div>
            <div><dt>{t('compare.deadline', 'Claim by')}</dt><dd>{detail ? <DateText value={detail.term.claimDeadlineAt} format="date" /> : '—'}</dd></div>
            <div><dt>{t('compare.housing', 'Housing available')}</dt><dd>{i.housingAvailable ? <span className="mmf-yes"><i className="bi bi-check-circle-fill" aria-hidden="true" /> {t('common.yes', 'Yes')}</span> : <span className="mmf-no"><i className="bi bi-dash-circle" aria-hidden="true" /> {t('common.no', 'No')}</span>}</dd></div>
            <div><dt>{t('cost.net', 'Estimated net cost')}</dt><dd><MoneyText amount={current.estimatedNetCost} /></dd></div>
          </dl>
          <div className="acts">
            <Link to={`/portal/offers/${current.slug}`} className="btn btn-sm btn-outline-primary">{t('assistant.viewOffer', 'View offer')}</Link>
            <Link to={`/portal/explore/${i.slug}`} className="btn btn-sm btn-outline-secondary"><i className="bi bi-geo-alt me-1" aria-hidden="true" />{t('planner.aboutCollege', 'About the college')}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
