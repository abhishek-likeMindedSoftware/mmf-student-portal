import { StrictMode, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Provider } from 'react-redux';
import { ToastProvider } from '@shared';
import { RouterProvider } from 'react-router-dom';
import { DisplayProvider } from './display';
import './i18n';
import { router } from './routes';
import { SessionBootstrap } from './SessionBootstrap';
import { store } from './store';

/** The toast viewport, with its close button named in the current language. */
function TranslatedToasts({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return <ToastProvider dismissLabel={t('common.dismiss', 'Dismiss')}>{children}</ToastProvider>;
}

export function App() {
  return (
    <StrictMode>
      <Provider store={store}>
        <DisplayProvider>
          <TranslatedToasts>
            <SessionBootstrap>
              <RouterProvider router={router} />
            </SessionBootstrap>
          </TranslatedToasts>
        </DisplayProvider>
      </Provider>
    </StrictMode>
  );
}
