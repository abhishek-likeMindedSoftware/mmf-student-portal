import { useTranslation } from 'react-i18next';
import { useProfileQuery } from '../../api';
import { PageHeader, QueryBoundary } from '../../components';
import { ProfileForm } from './ProfileForm';
import { ProfileView } from './ProfileView';

export function ProfilePage() {
  const { t } = useTranslation();
  const q = useProfileQuery();
  return (
    <>
      <PageHeader title={t('nav.profile', 'My Profile')} subtitle={t('profile.subtitle', 'What we know about you, and where it came from.')} />
      <QueryBoundary query={q} lines={6}>{p => <ProfileView profile={p} />}</QueryBoundary>
      <ProfileForm />
    </>
  );
}
