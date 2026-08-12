import { Outlet } from 'react-router-dom';
import { SessionControls } from '../features/auth/components/SessionControls';
import { useSessionControls } from '../features/auth/hooks/useSessionControls';
import { PublicHeader } from '../components/common/PublicHeader';

const adminLinks = [
  { to: '/admin', label: 'Dashboard' },
];

export function AdminLayout() {
  const sessionControls = useSessionControls();
  return (
    <div className="role-shell role-shell--admin">
      <PublicHeader
        links={adminLinks}
        actions={<SessionControls auth={sessionControls} />}
      />
      <Outlet />
    </div>
  );
}
