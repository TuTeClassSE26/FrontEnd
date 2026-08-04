import { Button, Typography, message } from 'antd';
import { LogoutOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../../../app/providers/AuthProvider';

export function SessionControls() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isPending, setIsPending] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();
  if (!user) return null;

  const signOut = async () => {
    setIsPending(true);
    try {
      await logout();
      navigate('/', { replace: true });
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : 'Không thể đăng xuất. Vui lòng thử lại.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="session-controls">
      {contextHolder}
      <Typography.Text className="session-controls__name">{user.fullName}</Typography.Text>
      <Button type="text" icon={<LogoutOutlined />} loading={isPending} onClick={() => void signOut()}>Đăng xuất</Button>
    </div>
  );
}
