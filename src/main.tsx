import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'leaflet/dist/leaflet.css';
import '@shared/theme/theme.css';
import './app/app.css';
import './app/modes.css';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';

/** In mock mode the service worker answers every /api call, so it must be running before the first render. */
async function start() {
  if (import.meta.env.VITE_API_MODE === 'mock') {
    const { worker } = await import('./mocks/browser');
    await worker.start({ onUnhandledRequest: 'error', quiet: true });
  }
  createRoot(document.getElementById('root')!).render(<App />);
}
void start();
