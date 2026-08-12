import { ForgotPasswordForm } from '../../features/auth/components/ForgotPasswordForm';
import { useForgotPassword } from '../../features/auth/hooks/useForgotPassword';

export function ForgotPasswordPage() {
  const auth = useForgotPassword();
  return <ForgotPasswordForm auth={auth} />;
}
