import { Button, Spin } from 'antd';
import {
  CalendarOutlined,
  CheckCircleOutlined,
  CloseOutlined,
  FileTextOutlined,
  LineChartOutlined,
  MessageOutlined,
  StarOutlined,
} from '@ant-design/icons';
import { useEffect, useState } from 'react';
import type { TeacherStudentDetail } from '../types/student-list.types';

interface TeacherStudentDetailModalProps {
  detail: TeacherStudentDetail | undefined;
  isLoading: boolean;
  error: Error | null;
  onClose: () => void;
  onRetry: () => void;
}

const tabs = ['Tổng quan', 'Tiến độ', 'Bài tập', 'Trao đổi', 'Học phí', 'Ghi chú'] as const;
type DetailTab = (typeof tabs)[number];

function formatDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(value));
}

function ProfileMeta({ label, value }: { label: string; value: string | null }) {
  return <span><b>{label}:</b> {value ?? 'Chưa cập nhật'}</span>;
}

function DemoLabel() {
  return <span className="teacher-student-detail__demo-label">Dữ liệu minh hoạ</span>;
}

function DemoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="teacher-student-detail__demo-card"><header><h3>{title}</h3><DemoLabel /></header>{children}</section>;
}

function OverviewMock() {
  return <div className="teacher-student-detail__overview">
    <DemoCard title="Tổng quan học tập"><div className="teacher-student-detail__stat-grid"><b>8.4 <small>↑ 0.6</small><span>Điểm TB</span></b><b>28/30<span>Chuyên cần</span></b><b>18/20 · 90%<span>Bài tập</span></b><b className="teacher-student-detail__positive">Đã đóng<span>Học phí</span></b></div></DemoCard>
    <div className="teacher-student-detail__two-columns">
      <DemoCard title="Xu hướng điểm số"><div className="teacher-student-detail__chart" aria-label="Biểu đồ xu hướng điểm minh hoạ"><i style={{ height: '42%' }} /><i style={{ height: '56%' }} /><i style={{ height: '48%' }} /><i style={{ height: '72%' }} /><i style={{ height: '68%' }} /><i style={{ height: '86%' }} /></div></DemoCard>
      <DemoCard title="Sắp đến hạn"><ul className="teacher-student-detail__deadline"><li><FileTextOutlined /><span><b>Quiz chương 4</b><small>Hạn nộp: Ngày mai</small></span><em>Ngày mai</em></li><li><CalendarOutlined /><span><b>Ôn tập giữa kỳ</b><small>Hạn nộp: 28/03</small></span><em>3 ngày nữa</em></li></ul></DemoCard>
    </div>
    <div className="teacher-student-detail__two-columns">
      <DemoCard title="Chuyên cần"><div className="teacher-student-detail__attendance"><div><b>93%</b><span>Có mặt</span></div><ul><li><i className="is-green" />Có mặt <b>28</b></li><li><i className="is-amber" />Có phép <b>1</b></li><li><i className="is-rose" />Không phép <b>1</b></li></ul></div></DemoCard>
      <DemoCard title="Điểm theo môn"><div className="teacher-student-detail__subjects">{[['Đại số', '86%'], ['Hình học', '92%'], ['Giải tích', '74%']].map(([subject, width]) => <div key={subject}><span>{subject}</span><i><b style={{ width }} /></i><strong>{Number.parseInt(width, 10) / 10}</strong></div>)}</div></DemoCard>
    </div>
    <DemoCard title="Hoạt động gần đây"><ul className="teacher-student-detail__activity"><li><FileTextOutlined /><span><b>Nộp bài: Bài tập chương 3</b><small>Hôm qua · 9.0 điểm</small></span></li><li><MessageOutlined /><span><b>Hỏi đáp: Phương trình bậc 2</b><small>2 ngày trước</small></span></li><li><StarOutlined /><span><b>Nhận xét: Làm tốt!</b><small>3 ngày trước</small></span></li></ul></DemoCard>
  </div>;
}

function DemoTabPane({ tab }: { tab: Exclude<DetailTab, 'Tổng quan'> }) {
  const content: Record<Exclude<DetailTab, 'Tổng quan'>, string> = {
    'Tiến độ': 'Biểu đồ tiến độ và mục tiêu học tập sẽ hiển thị tại đây.',
    'Bài tập': 'Danh sách bài tập và kết quả nộp bài sẽ hiển thị tại đây.',
    'Trao đổi': 'Lịch sử trao đổi giữa giáo viên, học viên và phụ huynh sẽ hiển thị tại đây.',
    'Học phí': 'Thông tin học phí và lịch sử thanh toán sẽ hiển thị tại đây.',
    'Ghi chú': 'Ghi chú riêng của giáo viên về học viên sẽ hiển thị tại đây.',
  };
  return <DemoCard title={tab}><div className="teacher-student-detail__empty-pane"><LineChartOutlined /><p>{content[tab]}</p></div></DemoCard>;
}

export function TeacherStudentDetailModal({ detail, isLoading, error, onClose, onRetry }: TeacherStudentDetailModalProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('Tổng quan');
  const isAccessError = error && 'status' in error && (error.status === 403 || error.status === 404);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  return <div className="teacher-student-detail__overlay" role="presentation" onMouseDown={onClose}>
    <section className="teacher-student-detail" role="dialog" aria-modal="true" aria-label="Chi tiết học viên" onMouseDown={(event) => event.stopPropagation()}>
      <button className="teacher-student-detail__close" type="button" aria-label="Đóng chi tiết học viên" onClick={onClose}><CloseOutlined /></button>
      {isLoading ? <div className="teacher-student-detail__state"><Spin size="large" /><span>Đang tải thông tin học viên…</span></div> : null}
      {error ? <div className="teacher-student-detail__state"><h2>Không thể tải chi tiết học viên</h2><p>{error.message}</p>{!isAccessError ? <Button type="primary" onClick={onRetry}>Thử lại</Button> : null}</div> : null}
      {detail ? <>
        <header className="teacher-student-detail__header">
          {detail.avatarUrl ? <img src={detail.avatarUrl} alt="" /> : <span aria-hidden="true">{detail.initials}</span>}
          <div className="teacher-student-detail__identity"><div className="teacher-student-detail__name-row"><h1>{detail.fullName}</h1><em className={`teacher-student-list__status teacher-student-list__status--${detail.enrollmentStatus.toLowerCase()}`}>{detail.enrollmentLabel}</em></div><p>{detail.className} · Lớp {detail.gradeLevel}</p><small>Tham gia {formatDate(detail.joinedAt)}</small><div className="teacher-student-detail__profile-meta"><ProfileMeta label="Email" value={detail.email} /><ProfileMeta label="Điện thoại" value={detail.phone} /><ProfileMeta label="Ngày sinh" value={detail.profile.dateOfBirth ? formatDate(detail.profile.dateOfBirth) : null} /><ProfileMeta label="Trường học" value={detail.profile.schoolName} /><ProfileMeta label="Phụ huynh" value={detail.profile.parentName} /><ProfileMeta label="SĐT phụ huynh" value={detail.profile.parentPhone} /></div></div>
        </header>
        <section className="teacher-student-detail__summary-grid" aria-label="Chỉ số học viên"><article><LineChartOutlined /><div><b>8.4</b><small>Điểm TB</small></div><DemoLabel /></article><article><CheckCircleOutlined /><div><b>96%</b><small>Chuyên cần</small></div><DemoLabel /></article><article><StarOutlined /><div><b>Học sinh khá</b><small>Xếp loại</small></div><DemoLabel /></article></section>
        <nav className="teacher-student-detail__tabs" role="tablist" aria-label="Nội dung chi tiết học viên">{tabs.map((tab) => <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} className={activeTab === tab ? 'is-active' : ''} onClick={() => setActiveTab(tab)}>{tab}</button>)}</nav>
        {activeTab === 'Tổng quan' ? <OverviewMock /> : <DemoTabPane tab={activeTab} />}
      </> : null}
    </section>
  </div>;
}
