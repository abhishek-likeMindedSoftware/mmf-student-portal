import { CollegeBanner, MoneyText, StatusBadge, type OfferCardDto } from '@shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { crestClass, initials } from './initials';

interface Props { offer: OfferCardDto; compared: boolean; compareDisabled: boolean; onToggleCompare: () => void; onToggleSave: () => void }

const SEGMENT: Record<string, string> = { CommunityCollege: 'Community college', StateUniversity: 'State university', UMass: 'UMass' };

/** One offer: a campus picture, the college, what it may cost, and the two quick actions (save, compare). */
export function OfferCard({ offer, compared, compareDisabled, onToggleCompare, onToggleSave }: Props) {
  const { t } = useTranslation();
  const i = offer.institution;
  return (
    <article className={`mmf-offer ${compared ? 'is-compared' : ''}`}>
      <div className="mmf-offer-photo">
        <CollegeBanner slug={i.slug} segment={i.segment} imageUrl={i.imageUrl} height={132} />
        <button type="button" className="mmf-photo-btn save" aria-pressed={offer.isSaved} aria-label={offer.isSaved ? t('offers.unsave', 'Remove {{name}} from saved', { name: i.shortName }) : t('offers.save', 'Save {{name}}', { name: i.shortName })} onClick={onToggleSave}>
          <i className={`bi ${offer.isSaved ? 'bi-heart-fill' : 'bi-heart'}`} aria-hidden="true" />
        </button>
        <button type="button" className={`mmf-photo-btn compare ${compared ? 'on' : ''}`} aria-pressed={compared} disabled={compareDisabled && !compared} onClick={onToggleCompare}>
          <i className={`bi ${compared ? 'bi-check-lg' : 'bi-plus-lg'}`} aria-hidden="true" />{compared ? t('offers.added', 'Added') : t('offers.compare', 'Compare')}<span className="visually-hidden"> {i.shortName}</span>
        </button>
        <span className={`mmf-crest ${crestClass(i.segment)}`} aria-hidden="true">{initials(i.shortName)}</span>
      </div>
      <div className="mmf-offer-main">
        <h3><Link to={`/portal/offers/${offer.slug}`}>{i.shortName}</Link></h3>
        <div className="text-secondary small">{t(`segment.${i.segment}`, SEGMENT[i.segment] ?? i.segment)} · {i.city}</div>
        {offer.programName && <p className="program">{offer.programName}</p>}
        <div className="d-flex flex-wrap gap-1 mt-2">
          <StatusBadge status={offer.status} />
          {i.housingAvailable && <span className="badge text-bg-light"><i className="bi bi-house me-1" aria-hidden="true" />{t('offers.housing', 'Housing')}</span>}
        </div>
      </div>
      <div className="mmf-cost">
        <div>
          <div className="label">{t('offers.netCost', 'Estimated net cost per year')}</div>
          <div className="value"><MoneyText amount={offer.estimatedNetCost} /></div>
          {offer.isSampleFigure && <div className="small text-secondary">{t('common.sampleFigure', 'sample figure')}</div>}
        </div>
        <Link to={`/portal/offers/${offer.slug}`} className="btn btn-sm btn-outline-primary">{t('offers.view', 'View offer')} <i className="bi bi-arrow-right ms-1" aria-hidden="true" /></Link>
      </div>
    </article>
  );
}
