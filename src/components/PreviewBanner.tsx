import { useTranslation } from 'react-i18next';

export function PreviewBanner() {
  const { t } = useTranslation();
  return (
    <div className="alert alert-warning rounded-0 mb-0 text-center py-2" role="status">
      <i className="bi bi-eye me-2" aria-hidden="true" />{t('preview.banner', 'Read-only preview. Changes are turned off.')}
    </div>
  );
}
