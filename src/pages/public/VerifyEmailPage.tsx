import { VerifyEmailFlow } from '../../features/auth/components/VerifyEmailFlow';
import { useVerifyEmail } from '../../features/auth/hooks/useVerifyEmail';

export function VerifyEmailPage() {
  const auth = useVerifyEmail();
  return <VerifyEmailFlow auth={auth} />;
}
