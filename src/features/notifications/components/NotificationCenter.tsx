import { Button, Card, Drawer, Form, Select, Space, Spin, Switch, Typography, message } from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AppNotification, NotificationFilters, NotificationRecipientRole, NotificationPreferences } from '../types';
import { notificationCategories } from '../types';
import { getNotificationTarget, notificationCategoryLabel } from '../notificationTarget';
import { NotificationList } from './NotificationList';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '../hooks/useNotificationList';
import { useNotificationPreferences, useUpdateNotificationPreferences } from '../hooks/useNotificationPreferences';

interface NotificationCenterProps {
  role: NotificationRecipientRole;
}

export function NotificationCenter({ role }: NotificationCenterProps) {
  const [filters, setFilters] = useState<NotificationFilters>({ readState: 'all' });
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [form] = Form.useForm<NotificationPreferences>();
  const navigate = useNavigate();
  const [messageApi, contextHolder] = message.useMessage();
  const notifications = useNotifications(role, filters);
  const preferences = useNotificationPreferences(role);
  const markRead = useMarkNotificationRead(role);
  const markAllReadMutation = useMarkAllNotificationsRead(role);
  const updatePreferences = useUpdateNotificationPreferences(role);

  const openNotification = async (notification: AppNotification) => {
    try {
      if (!notification.isRead) await markRead.mutateAsync(notification.id);
    } catch {
      messageApi.error('Không thể cập nhật trạng thái thông báo.');
      return;
    }
    const target = getNotificationTarget(notification, role);
    if (!target) {
      messageApi.warning('Nội dung liên quan không còn khả dụng hoặc bạn không có quyền truy cập.');
      return;
    }
    navigate(target);
  };

  const openPreferences = () => {
    if (preferences.data) form.setFieldsValue(preferences.data);
    setPreferencesOpen(true);
  };

  const savePreferences = async (values: NotificationPreferences) => {
    try {
      await updatePreferences.mutateAsync(values);
      messageApi.success('Đã lưu tùy chọn thông báo.');
      setPreferencesOpen(false);
    } catch {
      messageApi.error('Không thể lưu tùy chọn. Vui lòng thử lại.');
      if (preferences.data) form.setFieldsValue(preferences.data);
    }
  };

  const markAllRead = async () => {
    try {
      await markAllReadMutation.mutateAsync();
      messageApi.success('Đã đánh dấu tất cả thông báo là đã đọc.');
    } catch {
      messageApi.error('Không thể cập nhật thông báo. Vui lòng thử lại.');
    }
  };

  return (
    <>
      {contextHolder}
      <Card className="notification-center">
        <div className="notification-center__toolbar">
          <Space wrap>
            <Select
              aria-label="Lọc theo loại thông báo"
              value={filters.category}
              placeholder="Tất cả loại"
              allowClear
              style={{ minWidth: 170 }}
              onChange={(category) => setFilters((current) => ({ ...current, category }))}
              options={notificationCategories.map((category) => ({ value: category, label: notificationCategoryLabel(category) }))}
            />
            <Select
              aria-label="Lọc theo trạng thái đọc"
              value={filters.readState ?? 'all'}
              style={{ minWidth: 145 }}
              onChange={(readState) => setFilters((current) => ({ ...current, readState }))}
              options={[
                { value: 'all', label: 'Tất cả trạng thái' },
                { value: 'unread', label: 'Chưa đọc' },
                { value: 'read', label: 'Đã đọc' },
              ]}
            />
          </Space>
          <Space wrap>
            <Button onClick={() => void markAllRead()} loading={markAllReadMutation.isPending}>Đánh dấu tất cả đã đọc</Button>
            <Button icon={<SettingOutlined />} onClick={openPreferences}>Tùy chọn</Button>
          </Space>
        </div>

        {notifications.isLoading && <div className="notification-center__loading"><Spin /></div>}
        {notifications.isError && (
          <div className="notification-center__error">
            <Typography.Text type="danger">Không thể tải thông báo.</Typography.Text>
            <Button onClick={() => void notifications.refetch()}>Thử lại</Button>
          </div>
        )}
        {!notifications.isLoading && !notifications.isError && (
          <NotificationList notifications={notifications.data ?? []} onOpen={(item) => void openNotification(item)} />
        )}
      </Card>

      <Drawer title="Tùy chọn thông báo" open={preferencesOpen} onClose={() => setPreferencesOpen(false)} destroyOnHidden>
        <Form form={form} layout="vertical" initialValues={preferences.data} onFinish={(values) => void savePreferences(values)}>
          <Form.Item name="inAppEnabled" valuePropName="checked" label="Thông báo trong ứng dụng"><Switch /></Form.Item>
          <Form.Item name="emailEnabled" valuePropName="checked" label="Thông báo qua email"><Switch /></Form.Item>
          <Form.Item name="frequency" label="Tần suất tổng hợp" rules={[{ required: true, message: 'Hãy chọn tần suất.' }]}>
            <Select options={[
              { value: 'instant', label: 'Ngay lập tức' },
              { value: 'daily', label: 'Hàng ngày' },
              { value: 'weekly', label: 'Hàng tuần' },
            ]} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={updatePreferences.isPending}>Lưu tùy chọn</Button>
        </Form>
      </Drawer>
    </>
  );
}
