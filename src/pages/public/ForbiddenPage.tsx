import { ForbiddenState } from '../../features/auth/components/ForbiddenState';
import { useForbiddenFlow } from '../../features/auth/hooks/useForbiddenFlow';

export function ForbiddenPage() {
  const auth = useForbiddenFlow();
  return <ForbiddenState auth={auth} />;
}
