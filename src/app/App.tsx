import { StrictMode } from 'react';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { DisplayProvider } from './display';
import './i18n';
import { router } from './routes';
import { SessionBootstrap } from './SessionBootstrap';
import { store } from './store';

export function App() {
  return (
    <StrictMode>
      <Provider store={store}>
        <DisplayProvider>
          <SessionBootstrap>
            <RouterProvider router={router} />
          </SessionBootstrap>
        </DisplayProvider>
      </Provider>
    </StrictMode>
  );
}
