import { NotificationCenter } from '../../features/notifications/components/NotificationCenter';
import { useNotificationCenterFlow } from '../../features/notifications/hooks/useNotificationCenterFlow';

export function TeacherNotificationsPage() {
  const notifications = useNotificationCenterFlow('teacher');
  return (
    <main className="page-frame">
      <section className="page-hero"><p className="eyebrow">Teacher</p><h1>Thông báo</h1><p>Cập nhật về lịch dạy, học viên, điểm danh, học phí và hoạt động lớp học.</p></section>
      <NotificationCenter flow={notifications} />
    </main>
  );
}
