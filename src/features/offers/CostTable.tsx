import { MoneyText, type AidItemDto, type OfferCostDto } from '@shared';
import { useTranslation } from 'react-i18next';

/** Every cost and grant line by line, each labelled as an estimate (plan 11). */
export function CostTable({ costs, aid }: { costs: OfferCostDto; aid: AidItemDto[] }) {
  const { t } = useTranslation();
  const lines: [string, number | null][] = [
    [t('cost.tuition', 'Tuition'), costs.tuition], [t('cost.fees', 'Mandatory fees'), costs.mandatoryFees], [t('cost.housing', 'Housing'), costs.housing],
    [t('cost.meals', 'Meals'), costs.meals], [t('cost.books', 'Books and supplies'), costs.booksAndSupplies], [t('cost.transport', 'Transportation'), costs.transportation], [t('cost.personal', 'Personal expenses'), costs.personal],
  ];
  return (
    <div className="table-responsive"><table className="table align-middle mb-0">
      <caption className="visually-hidden">{t('cost.caption', 'Estimated yearly cost and grants')}</caption>
      <thead><tr><th scope="col">{t('cost.item', 'Item')}</th><th scope="col" className="text-end">{t('cost.amount', 'Per year')}</th></tr></thead>
      <tbody>
        {lines.filter(([, v]) => v !== null).map(([l, v]) => <tr key={l}><th scope="row" className="fw-normal">{l}</th><td className="text-end"><MoneyText amount={v} /></td></tr>)}
        <tr className="table-light"><th scope="row">{t('cost.total', 'Total cost')}</th><td className="text-end fw-semibold"><MoneyText amount={costs.totalCost} label={costs.isSampleFigure ? 'sample figure' : 'estimate'} /></td></tr>
        {aid.map(a => <tr key={a.name}><th scope="row" className="fw-normal text-success">{a.name}{a.isEstimate && <span className="small text-secondary"> ({t('cost.estimate', 'estimate')})</span>}</th><td className="text-end text-success">−<MoneyText amount={a.amount} /></td></tr>)}
        <tr className="table-light"><th scope="row">{t('cost.grants', 'Total grants')}</th><td className="text-end fw-semibold">−<MoneyText amount={costs.totalGrants} label="estimate" /></td></tr>
        <tr className="table-primary"><th scope="row">{t('cost.net', 'Estimated net cost')}</th><td className="text-end fw-bold fs-5"><MoneyText amount={costs.estimatedNetCost} label={costs.isSampleFigure ? 'sample figure' : 'estimate'} /></td></tr>
      </tbody>
    </table></div>
  );
}
