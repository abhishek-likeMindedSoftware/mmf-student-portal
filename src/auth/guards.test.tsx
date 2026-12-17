import { sessionSlice, signedIn, signedOut, type MeDto } from '@shared';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router-dom';
import { baseApi } from '../api';
import { paths } from '../app/paths';
import { PublicOnly, RequireGuardian, RequireLinkedForDone, RequireUnlinkedStudent } from './guards';

const student = (linkStatus: string): MeDto => ({
  userId: 'u1', email: 's@example.test', displayName: 'S', roles: ['Student'], emailVerified: true, isPreview: false,
  student: { studentId: 's1', linkStatus, preferredName: null, isUnder18: null, onboardingCompleted: true, onboardingSkipped: false, preferredLanguage: 'en' } as MeDto['student'],
});
const guardian: MeDto = { userId: 'u2', email: 'g@example.test', displayName: 'G', roles: ['Guardian'], emailVerified: true, isPreview: false };

function renderAt(initialPath: string, user: MeDto | null, routes: RouteObject[]) {
  const store = configureStore({
    reducer: { session: sessionSlice.reducer, [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  store.dispatch(user ? signedIn(user) : signedOut());
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] });
  render(<Provider store={store}><RouterProvider router={router} /></Provider>);
  return router;
}

const page = (name: string) => ({ path: name, element: <p>{name} page</p> });

describe('route guards', () => {
  it('PublicOnly shows the sign-in page to an anonymous visitor', () => {
    renderAt('/login', null, [{ element: <PublicOnly />, children: [page('login')] }]);
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  it('PublicOnly sends a signed-in linked student on to the portal', () => {
    const router = renderAt('/login', student('LinkedByDhe'), [
      { element: <PublicOnly />, children: [page('login')] },
      { path: 'portal', element: <p>portal page</p> },
    ]);
    expect(router.state.location.pathname).toBe(paths.portal);
  });

  it('RequireUnlinkedStudent sends an anonymous visitor to /login', () => {
    const router = renderAt('/link', null, [
      { element: <RequireUnlinkedStudent />, children: [page('link')] },
      page('login'),
    ]);
    expect(router.state.location.pathname).toBe(paths.login);
  });

  it('RequireUnlinkedStudent lets an unlinked student in and sends a linked one to /link/done', () => {
    renderAt('/link', student('NotLinked'), [{ element: <RequireUnlinkedStudent />, children: [page('link')] }]);
    expect(screen.getByText('link page')).toBeInTheDocument();
  });

  it('RequireUnlinkedStudent redirects a linked student to /link/done', () => {
    const router = renderAt('/link', student('LinkedByVerification'), [
      { element: <RequireUnlinkedStudent />, children: [page('link')] },
      page('link/done'),
    ]);
    expect(router.state.location.pathname).toBe(paths.linkDone);
  });

  it('RequireLinkedForDone sends an unlinked student back to /link', () => {
    const router = renderAt('/link/done', student('NotLinked'), [
      { element: <RequireLinkedForDone />, children: [page('link/done')] },
      page('link'),
    ]);
    expect(router.state.location.pathname).toBe(paths.link);
  });

  it('RequireGuardian admits a guardian and turns a student away', () => {
    renderAt('/family', guardian, [{ element: <RequireGuardian />, children: [page('family')] }]);
    expect(screen.getByText('family page')).toBeInTheDocument();
  });

  it('RequireGuardian sends a student to their own landing page', () => {
    const router = renderAt('/family', student('NotLinked'), [
      { element: <RequireGuardian />, children: [page('family')] },
      page('link'),
    ]);
    expect(router.state.location.pathname).toBe(paths.link);
  });
});
