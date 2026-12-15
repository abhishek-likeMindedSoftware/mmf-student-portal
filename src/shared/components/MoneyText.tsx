import { useTranslation } from 'react-i18next';
import { formatMoney } from '../format';

/** Whole dollars, always labeled so nobody reads an estimate as a bill (plan 5.3). */
export function MoneyText({ amount, label }: { amount: number | null | undefined; label?: 'estimate' | 'sample figure' }) {
  const { t } = useTranslation();
  return (
    <span className="tabular">
      {formatMoney(amount)}
      {label && <span className="small text-secondary ms-1">{label === 'estimate' ? t('common.estimate', 'estimate') : t('common.sampleFigure', 'sample figure')}</span>}
    </span>
  );
}
