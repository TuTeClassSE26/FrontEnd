import { ResetPasswordForm } from '../../features/auth/components/ResetPasswordForm';
import { useResetPassword } from '../../features/auth/hooks/useResetPassword';

export function ResetPasswordPage() {
  const auth = useResetPassword();
  return <ResetPasswordForm auth={auth} />;
}
