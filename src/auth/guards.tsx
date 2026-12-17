import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { isLinked, landingPathFor, useAuth } from '../app/hooks';
import { useLiveMessages } from '../app/useLiveMessages';
import { paths } from '../app/paths';

/** Route guards (plan 7.2). Each one renders its children (`<Outlet />`) or redirects; none of them fetch. */

/** Auth pages: a signed-in user is sent on to where they belong. */
export function PublicOnly() {
  const { user } = useAuth();
  const { state } = useLocation();
  if (!user) return <Outlet />;
  // Go back to the page that sent them to sign in, but only when they are allowed there.
  const from = (state as { from?: string } | null)?.from;
  const landing = landingPathFor(user);
  const canReturn = from && (landing === paths.portal || landing === paths.welcome ? from.startsWith(paths.portal) : from.startsWith(landing));
  return <Navigate to={canReturn ? from : landing} replace />;
}

function useSignedIn(role: 'Student' | 'Guardian') {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  if (!user) return { redirect: <Navigate to={paths.login} replace state={{ from: pathname + search }} />, user: null };
  if (!user.roles.includes(role)) return { redirect: <Navigate to={landingPathFor(user)} replace />, user: null };
  return { redirect: null, user };
}

/** Student routes for someone whose record is not linked yet (`/link/*`). */
export function RequireUnlinkedStudent() {
  const { redirect, user } = useSignedIn('Student');
  if (redirect) return redirect;
  if (isLinked(user)) return <Navigate to={paths.linkDone} replace />;
  return <Outlet />;
}

/** `/link/done` only makes sense once linked. */
export function RequireLinkedForDone() {
  const { redirect, user } = useSignedIn('Student');
  if (redirect) return redirect;
  if (!isLinked(user)) return <Navigate to={landingPathFor(user!)} replace />;
  return <Outlet />;
}

/** The portal itself: a student whose record is linked. */
export function RequireLinkedStudent() {
  const { redirect, user } = useSignedIn('Student');
  useLiveMessages(!redirect && isLinked(user));
  if (redirect) return redirect;
  if (!isLinked(user)) return <Navigate to={landingPathFor(user!)} replace />;
  return <Outlet />;
}

/** The Family view. */
export function RequireGuardian() {
  const { redirect } = useSignedIn('Guardian');
  return redirect ?? <Outlet />;
}
