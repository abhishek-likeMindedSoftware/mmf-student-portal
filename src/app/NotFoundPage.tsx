import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main id="main" className="container py-5 text-center">
      <h1 className="h3">{t('notFound.title', 'We could not find that page')}</h1>
      <p className="text-secondary">{t('notFound.body', 'The link may be old or mistyped.')}</p>
      <Link to="/" className="btn btn-primary">{t('notFound.home', 'Go to the start')}</Link>
    </main>
  );
}
