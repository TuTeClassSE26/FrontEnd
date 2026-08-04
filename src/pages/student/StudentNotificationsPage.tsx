import { NotificationCenter } from '../../features/notifications/components/NotificationCenter';

export function StudentNotificationsPage() {
  return (
    <main className="page-frame">
      <section className="page-hero"><p className="eyebrow">Student</p><h1>Thông báo</h1><p>Cập nhật về lịch học, bài tập, tài liệu, học phí và hoạt động trong lớp.</p></section>
      <NotificationCenter role="student" />
    </main>
  );
}
