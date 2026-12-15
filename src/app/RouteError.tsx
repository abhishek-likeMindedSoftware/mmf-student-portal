import { useTranslation } from 'react-i18next';
import { Link, useRouteError } from 'react-router-dom';

/** The router's last line of defence: a render error shows a calm message instead of a blank page. */
export function RouteError() {
  const { t } = useTranslation();
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return (
    <main id="main" className="container py-5 text-center" role="alert">
      <h1 className="h3">{t('routeError.title', 'Something went wrong')}</h1>
      <p className="text-secondary">{t('routeError.body', 'Please try again. If it keeps happening, contact support.')}</p>
      <Link to="/" className="btn btn-primary">{t('notFound.home', 'Go to the start')}</Link>
    </main>
  );
}
