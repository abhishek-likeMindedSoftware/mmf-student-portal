import { isApiError, messageForCode } from '@shared';
import { useTranslation } from 'react-i18next';

/** Maps an API error to a translated message (plan 8.5), with a retry button when the call can be repeated. */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  const code = isApiError(error) ? error.errorCode : null;
  const text = code ? t(`errors.${code}`, messageForCode(code)) : isApiError(error) ? error.message : t('errors.SERVER_ERROR', messageForCode('SERVER_ERROR'));
  return (
    <div className="alert alert-danger d-flex flex-wrap align-items-center justify-content-between gap-2" role="alert">
      <span><i className="bi bi-exclamation-octagon-fill me-2" aria-hidden="true" />{text}</span>
      {onRetry && <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRetry}>{t('common.tryAgain', 'Try again')}</button>}
    </div>
  );
}
