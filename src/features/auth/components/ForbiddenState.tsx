import { Button, Result } from 'antd';
import { useNavigate } from 'react-router-dom';
import { dashboardPath } from '../../../shared/constants/routes';
import { useAuth } from '../../../app/providers/AuthProvider';

export function ForbiddenState() {
  const { user } = useAuth();
  const navigate = useNavigate();
  return <Result status="403" title="Bạn không có quyền truy cập" subTitle="Tài khoản hiện tại không được phép mở trang này." extra={<Button type="primary" onClick={() => navigate(user ? dashboardPath(user.role) : '/')}>Về không gian của tôi</Button>} />;
}
