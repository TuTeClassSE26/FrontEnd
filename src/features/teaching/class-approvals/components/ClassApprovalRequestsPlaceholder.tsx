import { ClockCircleOutlined } from '@ant-design/icons';
import './classApprovalRequestsPlaceholder.css';

export function ClassApprovalRequestsPlaceholder({ classId }: { classId: string | undefined }) {
  return (
    <main className="teacher-class-approvals">
      <section>
        <span><ClockCircleOutlined /></span>
        <div><p>Yêu cầu vào lớp</p><h1>Duyệt học sinh</h1><small>{classId ? `Lớp: ${classId}` : 'Không tìm thấy mã lớp'}</small></div>
      </section>
      <article><h2>Đang phát triển</h2><p>Danh sách yêu cầu và thao tác duyệt/từ chối sẽ được tích hợp khi Backend có contract tương ứng.</p></article>
    </main>
  );
}
