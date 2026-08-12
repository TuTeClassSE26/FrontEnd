import { NotificationCenter } from '../../features/notifications/components/NotificationCenter';
import { useNotificationCenterFlow } from '../../features/notifications/hooks/useNotificationCenterFlow';

export function StudentNotificationsPage() {
  const notifications = useNotificationCenterFlow('student');
  return (
    <main className="page-frame">
      <section className="page-hero"><p className="eyebrow">Student</p><h1>Thông báo</h1><p>Cập nhật về lịch học, bài tập, tài liệu, học phí và hoạt động trong lớp.</p></section>
      <NotificationCenter flow={notifications} />
    </main>
  );
}
