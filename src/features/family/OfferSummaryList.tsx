import { MoneyText, StatusBadge, type OfferCardDto } from '@shared';

/** A compact, read-only list of offers for the family view. */
export function OfferSummaryList({ offers }: { offers: OfferCardDto[] }) {
  return (
    <ul className="list-group list-group-flush">
      {offers.map(o => (
        <li key={o.slug} className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2">
          <span><span className="fw-semibold">{o.institution.shortName}</span><span className="d-block small text-secondary">{o.institution.city}</span></span>
          <span className="text-end"><StatusBadge status={o.status} /><span className="d-block small"><MoneyText amount={o.estimatedNetCost} label="sample figure" /></span></span>
        </li>
      ))}
    </ul>
  );
}
