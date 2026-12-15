import { useTranslation } from 'react-i18next';
import { formatDate, formatDateTime } from '../format';

export function DateText({ value, format = 'dateTime' }: { value: string | null | undefined; format?: 'date' | 'dateTime' }) {
  const { i18n } = useTranslation();
  if (!value) return null;
  const locale = i18n.language?.startsWith('es') ? 'es-US' : 'en-US';
  return <time dateTime={value}>{format === 'date' ? formatDate(value, locale) : formatDateTime(value, locale)}</time>;
}
