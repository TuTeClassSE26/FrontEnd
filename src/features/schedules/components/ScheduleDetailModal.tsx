import {
  CalendarOutlined,
  ClockCircleOutlined,
  EnvironmentOutlined,
  LinkOutlined,
  ReadOutlined,
} from '@ant-design/icons';
import { Modal, Tag } from 'antd';
import { useScheduleSessionDetail } from '../hooks/useTeacherSchedules';

interface ScheduleDetailModalProps {
  sessionId: string | null;
  onClose: () => void;
  isTeacher: boolean;
}

function formatSessionDate(dateString?: string) {
  if (!dateString) return '';
  const d = new Date(dateString);
  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

function formatSessionTime(startIso?: string, endIso?: string) {
  if (!startIso || !endIso) return '';
  const s = new Date(startIso);
  const e = new Date(endIso);
  const startTime = `${String(s.getHours()).padStart(2, '0')}:${String(s.getMinutes()).padStart(2, '0')}`;
  const endTime = `${String(e.getHours()).padStart(2, '0')}:${String(e.getMinutes()).padStart(2, '0')}`;
  return `${startTime} - ${endTime}`;
}

export function ScheduleDetailModal({
  sessionId,
  onClose,
  isTeacher,
}: ScheduleDetailModalProps) {
  const { data: session, isLoading, error } = useScheduleSessionDetail(sessionId);

  return (
    <Modal
      title="Chi tiết buổi học"
      open={Boolean(sessionId)}
      onCancel={onClose}
      footer={null}
      destroyOnClose
      className="teacher-schedule-detail-modal"
    >
      {isLoading ? (
        <div className="teacher-schedule-modal-state">Đang tải thông tin buổi học...</div>
      ) : error || !session ? (
        <div className="teacher-schedule-modal-state">Không thể tải thông tin buổi học.</div>
      ) : (
        <div className="teacher-schedule-detail">
          <div className="teacher-schedule-detail__header">
            <h3>{session.className}</h3>
            {session.subjectName && (
              <span className="teacher-schedule-detail__subject">{session.subjectName}</span>
            )}
            <Tag color={session.status === 'Scheduled' ? 'blue' : 'default'}>
              {session.status === 'Scheduled' ? 'Đã lên lịch' : session.status || 'Chưa diễn ra'}
            </Tag>
          </div>

          <ul className="teacher-schedule-detail__list">
            <li>
              <CalendarOutlined />
              <div>
                <strong>Ngày học:</strong>
                <span>{formatSessionDate(session.startDateTime)}</span>
              </div>
            </li>
            <li>
              <ClockCircleOutlined />
              <div>
                <strong>Thời gian:</strong>
                <span>{formatSessionTime(session.startDateTime, session.endDateTime)}</span>
              </div>
            </li>
            {session.location && (
              <li>
                <EnvironmentOutlined />
                <div>
                  <strong>Địa điểm:</strong>
                  <span>{session.location}</span>
                </div>
              </li>
            )}
            {session.meetingLink && (
              <li>
                <LinkOutlined />
                <div>
                  <strong>Link lớp học online:</strong>
                  <a href={session.meetingLink} target="_blank" rel="noopener noreferrer">
                    {session.meetingLink}
                  </a>
                </div>
              </li>
            )}
          </ul>

          {session.lesson && (
            <div className="teacher-schedule-detail__lesson">
              <h4>
                <ReadOutlined /> {session.lesson.title}
              </h4>
              {session.lesson.contentSummary && <p>{session.lesson.contentSummary}</p>}
              {isTeacher && session.lesson.teacherNote && (
                <div className="teacher-schedule-detail__note">
                  <strong>Ghi chú cho giáo viên:</strong> {session.lesson.teacherNote}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
