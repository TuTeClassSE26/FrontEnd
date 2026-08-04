import { NotificationCenter } from '../../features/notifications/components/NotificationCenter';

export function TeacherNotificationsPage() {
  return (
    <main className="page-frame">
      <section className="page-hero"><p className="eyebrow">Teacher</p><h1>Thông báo</h1><p>Cập nhật về lịch dạy, học viên, điểm danh, học phí và hoạt động lớp học.</p></section>
      <NotificationCenter role="teacher" />
    </main>
  );
}
