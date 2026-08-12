import { Button, Card, Drawer, Form, Select, Space, Spin, Switch, Typography } from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import type { NotificationCenterController, NotificationPreferences } from '../types';
import { notificationCategories } from '../types';
import { notificationCategoryLabel } from '../utils/notificationTarget';
import { NotificationList } from './NotificationList';

export function NotificationCenter({ flow }: { flow: NotificationCenterController }) {
  return (
    <>
      {flow.messageContextHolder}
      <Card className="notification-center">
        <div className="notification-center__toolbar">
          <Space wrap>
            <Select
              aria-label="Lọc theo loại thông báo"
              value={flow.filters.category}
              placeholder="Tất cả loại"
              allowClear
              style={{ minWidth: 170 }}
              onChange={flow.setCategory}
              options={notificationCategories.map((category) => ({ value: category, label: notificationCategoryLabel(category) }))}
            />
            <Select
              aria-label="Lọc theo trạng thái đọc"
              value={flow.filters.readState ?? 'all'}
              style={{ minWidth: 145 }}
              onChange={flow.setReadState}
              options={[
                { value: 'all', label: 'Tất cả trạng thái' },
                { value: 'unread', label: 'Chưa đọc' },
                { value: 'read', label: 'Đã đọc' },
              ]}
            />
          </Space>
          <Space wrap>
            <Button onClick={() => void flow.markAllRead()} loading={flow.markAllPending}>Đánh dấu tất cả đã đọc</Button>
            <Button icon={<SettingOutlined />} onClick={flow.openPreferences}>Tùy chọn</Button>
          </Space>
        </div>

        {flow.notifications.isLoading && <div className="notification-center__loading"><Spin /></div>}
        {flow.notifications.isError && (
          <div className="notification-center__error">
            <Typography.Text type="danger">Không thể tải thông báo.</Typography.Text>
            <Button onClick={() => void flow.notifications.refetch()}>Thử lại</Button>
          </div>
        )}
        {!flow.notifications.isLoading && !flow.notifications.isError && (
          <NotificationList notifications={flow.notifications.data ?? []} onOpen={(item) => void flow.openNotification(item)} />
        )}
      </Card>

      <Drawer title="Tùy chọn thông báo" open={flow.preferencesOpen} onClose={flow.closePreferences} destroyOnHidden>
        <Form<NotificationPreferences>
          form={flow.form}
          layout="vertical"
          initialValues={flow.preferences}
          onFinish={(values) => void flow.savePreferences(values)}
        >
          <Form.Item name="inAppEnabled" valuePropName="checked" label="Thông báo trong ứng dụng"><Switch /></Form.Item>
          <Form.Item name="emailEnabled" valuePropName="checked" label="Thông báo qua email"><Switch /></Form.Item>
          <Form.Item name="frequency" label="Tần suất tổng hợp" rules={[{ required: true, message: 'Hãy chọn tần suất.' }]}>
            <Select options={[
              { value: 'instant', label: 'Ngay lập tức' },
              { value: 'daily', label: 'Hàng ngày' },
              { value: 'weekly', label: 'Hàng tuần' },
            ]} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={flow.updatePreferencesPending}>Lưu tùy chọn</Button>
        </Form>
      </Drawer>
    </>
  );
}
