import { Outlet } from 'react-router-dom';
import { PublicHeader } from '../components/common/PublicHeader';

export function PublicLayout() {
  return (
    <div className="role-shell role-shell--public">
      <PublicHeader />
      <Outlet />
    </div>
  );
}
