import { ProfileScreen } from '../../features/profile/components/ProfileScreen';
import { useProfileFlow } from '../../features/profile/hooks/useProfileFlow';

export function ProfilePage() {
  const profile = useProfileFlow();
  return <ProfileScreen flow={profile} />;
}
