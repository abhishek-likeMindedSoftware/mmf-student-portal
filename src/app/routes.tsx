import { createBrowserRouter, Navigate } from 'react-router-dom';
import { InvitePage, LoginPage } from '../features/auth';
import { ActivityPage } from '../features/activity/ActivityPage';
import { ChecklistPage } from '../features/checklist';
import { DocumentsPage } from '../features/documents';
import { ConsentPage, FamilyAccessPage, GuardianHomePage, OpenLinkPage, RequireFamilySession } from '../features/family';
import { HelpPage } from '../features/help';
import { MessagesPage } from '../features/messages';
import { NotificationsPage } from '../features/notifications';
import { PreviewEntryPage } from '../features/preview';
import { ImpersonationEntryPage } from '../features/impersonation';
import { HomePage } from '../features/home';
import { LandingPage } from '../features/landing';
import { FindRecordPage, LockedPage, RecordLinkedPage, VerifyIdentityPage } from '../features/linking';
import { ClaimWizardPage, ConfirmationPage, ReviewPage } from '../features/claim';
import { ExplorePage, InstitutionPage } from '../features/explore';
import { PlannerPage } from '../features/planner';
import { ComparePage, MyOffersPage, OfferDetailPage } from '../features/offers';
import { ProfilePage } from '../features/profile';
import { PrioritiesPage, WelcomeLayout, WelcomePage, WelcomeProfilePage } from '../features/welcome';
import { AuthLayout, PortalLayout, SimpleLayout } from '../layout';
import { PublicOnly, RequireLinkedForDone, RequireLinkedStudent, RequireUnlinkedStudent } from '../auth/guards';
import { NotFoundPage } from './NotFoundPage';
import { RouteError } from './RouteError';

/** Every route in plan 7.2. Features are added here, one group at a time. */
export const router = createBrowserRouter([
  { path: '/', element: <LandingPage />, errorElement: <RouteError /> },
  {
    element: <PublicOnly />, errorElement: <RouteError />,
    children: [{
      element: <AuthLayout />,
      children: [
        { path: 'login', element: <LoginPage /> },
        { path: 'invite', element: <InvitePage /> },
      ],
    }],
  },
  {
    element: <SimpleLayout width="wide" />, errorElement: <RouteError />,
    children: [
      { element: <RequireUnlinkedStudent />, children: [
        { path: 'link', element: <FindRecordPage /> },
        { path: 'link/verify', element: <VerifyIdentityPage /> },
        { path: 'link/locked', element: <LockedPage /> },
      ] },
      { element: <RequireLinkedForDone />, children: [{ path: 'link/done', element: <RecordLinkedPage /> }] },
    ],
  },
  {
    path: '/portal', element: <RequireLinkedStudent />, errorElement: <RouteError />,
    children: [{
      element: <PortalLayout />,
      children: [
        { index: true, element: <HomePage /> },
        { path: 'welcome', element: <WelcomeLayout />, children: [
          { index: true, element: <WelcomePage /> },
          { path: 'profile', element: <WelcomeProfilePage /> },
          { path: 'priorities', element: <PrioritiesPage /> },
        ] },
        { path: 'checklist', element: <ChecklistPage /> },
        { path: 'offers', element: <MyOffersPage /> },
        { path: 'offers/:slug', element: <OfferDetailPage /> },
        { path: 'compare', element: <ComparePage /> },
        { path: 'explore', element: <ExplorePage /> },
        { path: 'explore/:slug', element: <InstitutionPage /> },
        { path: 'planner', element: <PlannerPage /> },
        { path: 'planner/:slug', element: <PlannerPage /> },
        { path: 'claim', element: <ClaimWizardPage /> },
        { path: 'claim/review', element: <ReviewPage /> },
        { path: 'claim/:claimNumber/confirmation', element: <ConfirmationPage /> },
        { path: 'documents', element: <DocumentsPage /> },
        { path: 'messages', element: <MessagesPage /> },
        { path: 'messages/:id', element: <MessagesPage /> },
        { path: 'activity', element: <ActivityPage /> },
        { path: 'profile', element: <ProfilePage /> },
        { path: 'family', element: <FamilyAccessPage /> },
        { path: 'notifications', element: <NotificationsPage /> },
        { path: 'help', element: <HelpPage /> },
        { path: '*', element: <Navigate to="/portal" replace /> },
      ],
    }],
  },
  {
    path: '/family', errorElement: <RouteError />,
    children: [
      // A parent or guardian has no account: the secure link starts a short session (a cookie), and these pages need it.
      { element: <SimpleLayout width="wide" />, children: [
        { path: 'open/:token', element: <OpenLinkPage /> },
        { element: <RequireFamilySession />, children: [{ index: true, element: <GuardianHomePage /> }, { path: 'consent/:claimNumber', element: <ConsentPage /> }] },
      ] },
    ],
  },
  { path: '/preview', element: <PreviewEntryPage />, errorElement: <RouteError /> },
  { path: '/impersonate', element: <ImpersonationEntryPage />, errorElement: <RouteError /> },
  { path: '*', element: <NotFoundPage /> },
]);
