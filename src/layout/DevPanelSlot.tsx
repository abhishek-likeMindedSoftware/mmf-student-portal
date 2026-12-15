import { lazy, Suspense } from 'react';

const MOCK = import.meta.env.VITE_API_MODE === 'mock';
const DevPanel = MOCK ? lazy(() => import('../mocks/DevPanel')) : null;

/** Renders the Demo button and its controls in mock mode only (in the header, or pinned top-right on pages without one); in live mode the mock code is never loaded. */
export function DevPanelSlot({ placement = 'header' }: { placement?: 'header' | 'corner' }) {
  return DevPanel ? <Suspense fallback={null}><DevPanel placement={placement} /></Suspense> : null;
}
