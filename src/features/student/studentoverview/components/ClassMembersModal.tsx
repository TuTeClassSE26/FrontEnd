import React, { useEffect, useState } from 'react';
import { Avatar, Modal, Spin, Tag } from 'antd';
import { LockOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import type { ClassGradesResponse, ClassMembersResponse } from '../types/models';

interface ClassMembersModalProps {
  open: boolean;
  classId: string | null;
  className?: string;
  onClose: () => void;
  onFetchMembers?: (classId: string) => Promise<ClassMembersResponse>;
  onFetchGrades?: (classId: string) => Promise<ClassGradesResponse | null>;
}

function formatDateLabel(isoString?: string) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${day}/${month}/${d.getFullYear()}`;
  } catch {
    return isoString;
  }
}

export const ClassMembersModal: React.FC<ClassMembersModalProps> = ({
  open,
  classId,
  className,
  onClose,
  onFetchMembers,
  onFetchGrades,
}) => {
  const [loading, setLoading] = useState(false);
  const [membersData, setMembersData] = useState<ClassMembersResponse | null>(null);
  const [gradesData, setGradesData] = useState<ClassGradesResponse | null>(null);

  useEffect(() => {
    if (!open || !classId || !onFetchMembers || !onFetchGrades) return;

    let isMounted = true;
    setLoading(true);

    Promise.all([
      onFetchMembers(classId),
      onFetchGrades(classId),
    ])
      .then(([membersRes, gradesRes]) => {
        if (!isMounted) return;
        setMembersData(membersRes);
        setGradesData(gradesRes);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [open, classId, onFetchMembers, onFetchGrades]);

  const displayClassName = membersData?.className || className || 'Lớp học';

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      title={
        <div className="student-members-modal__title">
          <TeamOutlined className="student-members-modal__title-icon" />
          <div>
            <h3>Danh sách thành viên lớp</h3>
            <span className="student-members-modal__subtitle">{displayClassName}</span>
          </div>
        </div>
      }
      className="student-members-modal"
      width={560}
      destroyOnClose
    >
      {loading ? (
        <div className="student-members-modal__loading">
          <Spin tip="Đang tải danh sách thành viên..." />
        </div>
      ) : (
        <div className="student-members-modal__body">
          {/* Status Badge regarding Grade viewing permission */}
          {gradesData && !gradesData.allowStudentViewGrades && (
            <div className="student-members-modal__grade-notice">
              <LockOutlined />
              <span>Giáo viên đã tắt chức năng xem điểm cho lớp này</span>
            </div>
          )}

          {/* Teacher Section */}
          <div className="student-members-modal__section">
            <h4 className="student-members-modal__section-head">Giáo viên chủ nhiệm</h4>
            {membersData?.teacher ? (
              <div className="student-members-modal__user-card teacher-card">
                <Avatar
                  size={44}
                  src={membersData.teacher.avatarUrl || undefined}
                  icon={!membersData.teacher.avatarUrl ? <UserOutlined /> : undefined}
                  className="student-members-modal__avatar"
                />
                <div className="student-members-modal__user-info">
                  <strong>{membersData.teacher.fullName}</strong>
                  <small>Giáo viên sở hữu lớp</small>
                </div>
                <Tag color="orange" className="student-members-modal__role-tag">
                  Giáo viên
                </Tag>
              </div>
            ) : (
              <div className="student-members-modal__empty">Chưa có thông tin giáo viên</div>
            )}
          </div>

          {/* Students Section */}
          <div className="student-members-modal__section">
            <div className="student-members-modal__section-row">
              <h4 className="student-members-modal__section-head">Học sinh</h4>
              <span className="student-members-modal__count">
                {membersData?.totalStudents ?? membersData?.students.length ?? 0} thành viên
              </span>
            </div>

            {!membersData?.students || membersData.students.length === 0 ? (
              <div className="student-members-modal__empty">Chưa có học sinh nào trong lớp</div>
            ) : (
              <div className="student-members-modal__student-list">
                {membersData.students.map((student) => (
                  <div key={student.studentId} className="student-members-modal__user-card">
                    <Avatar
                      size={40}
                      src={student.avatarUrl || undefined}
                      icon={!student.avatarUrl ? <UserOutlined /> : undefined}
                      className="student-members-modal__avatar"
                    />
                    <div className="student-members-modal__user-info">
                      <strong>{student.fullName}</strong>
                      {student.joinedAt && (
                        <small>Tham gia: {formatDateLabel(student.joinedAt)}</small>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};
