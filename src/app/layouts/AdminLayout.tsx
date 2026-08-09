import { Outlet } from 'react-router-dom';
import { SessionControls } from '../../features/auth/components/SessionControls';
import { PublicHeader } from '../../shared/components/navigation/PublicHeader';

const adminLinks = [
  { to: '/admin', label: 'Dashboard' },
];

export function AdminLayout() {
  return (
    <div className="role-shell role-shell--admin">
      <PublicHeader
        links={adminLinks}
        actions={<SessionControls />}
      />
      <Outlet />
    </div>
  );
}
