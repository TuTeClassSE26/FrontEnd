import { CheckEmailFlow } from '../../features/auth/components/CheckEmailFlow';
import { useCheckEmail } from '../../features/auth/hooks/useCheckEmail';

export function CheckEmailPage() {
  const auth = useCheckEmail();
  return <CheckEmailFlow auth={auth} />;
}
