import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { dashboardPath } from '../../../shared/constants/routes';

export function useForbiddenFlow() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const target = user ? dashboardPath(user.role) : '/';
  return { target, goToTarget: () => navigate(target) };
}
