import { Button, Result } from 'antd';
import type { ForbiddenController } from '../types/controllers/session.controllers';

export function ForbiddenState({ auth }: { auth: ForbiddenController }) {
  return <Result status="403" title="Bạn không có quyền truy cập" subTitle="Tài khoản hiện tại không được phép mở trang này." extra={<Button type="primary" onClick={auth.goToTarget}>Về không gian của tôi</Button>} />;
}
