import {
  BarChartOutlined,
  CloseOutlined,
  FileTextOutlined,
  HomeOutlined,
  NodeIndexOutlined,
} from "@ant-design/icons";
import { useEffect } from "react";
import { Alert, Button, DatePicker, Modal, Spin, Tabs, Tooltip } from "antd";
import dayjs from "dayjs";
import { resolveAvatarUrl } from "@/shared/utils/avatar";
import type { AttendanceCounts, TeacherStudentDetail } from "@/features/classes/types/classStudent.types";
import { formatOverviewGradeLevel } from "@/features/classes/utils/teacherOverviewPresentation";
import { TeacherLearningPathTab } from "@/features/learning-path";
import { createLogger } from "@/services/logger";
import { StudentOverviewTab } from "./StudentOverviewTab";
import { StudentNotesTab } from "./StudentNotesTab";
import { StudentProgressTabContainer } from "./StudentProgressTabContainer";
import "./teacherStudentDetail.css";

const logger = createLogger("TeacherStudentDetail");

export function TeacherStudentDetailModal({
  detail,
  isLoading,
  error,
  attendanceCounts,
  initialTab = "overview",
  onClose,
  onRetry,
}: {
  detail?: TeacherStudentDetail;
  isLoading: boolean;
  error: Error | null;
  attendanceCounts: AttendanceCounts | null;
  initialTab?: "overview" | "notes";
  onClose(): void;
  onRetry(): void;
}) {
  const classId = detail?.classId;
  const studentId = detail?.studentId;
  useEffect(() => {
    if (!classId || !studentId) return;
    logger.info("popup.opened", { classId, studentId });
  }, [classId, studentId]);

  return (
    <Modal
      open
      centered
      title={null}
      footer={null}
      closable={false}
      width={1280}
      onCancel={onClose}
      className="teacher-student-detail"
    >
      {!detail && (
        <div className="teacher-student-detail__bar">
          <Button
            type="text"
            className="teacher-student-detail__close"
            aria-label="Đóng"
            icon={<CloseOutlined />}
            onClick={onClose}
          />
        </div>
      )}
      {isLoading && (
        <div className="teacher-student-detail__loading">
          <Spin size="large" />
        </div>
      )}
      {error && (
        <Alert
          type="error"
          showIcon
          message={error.message}
          action={
            <Button size="small" onClick={onRetry}>
              Thử lại
            </Button>
          }
        />
      )}
      {detail && (
        <>
          <header className="teacher-student-detail__header">
            <div className="teacher-student-detail__avatar">
              {detail.avatarUrl ? (
                <img
                  src={resolveAvatarUrl(detail.avatarUrl)!}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    if (e.currentTarget.parentElement) {
                      e.currentTarget.parentElement.innerText = detail.initials;
                    }
                  }}
                />
              ) : (
                detail.initials
              )}
            </div>
            <div className="teacher-student-detail__identity">
              <h2>{detail.fullName}</h2>
              <p>
                {[detail.className, formatOverviewGradeLevel(detail.gradeLevel)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <Tooltip title="Đang phát triển">
              <span className="teacher-student-detail__range">
                <DatePicker.RangePicker
                  disabled
                  format="DD/MM/YYYY"
                  aria-label="Khoảng thời gian đang xem"
                  value={[dayjs(detail.joinedAt), dayjs()]}
                />
              </span>
            </Tooltip>
            <Button
              type="text"
              className="teacher-student-detail__close"
              aria-label="Đóng"
              icon={<CloseOutlined />}
              onClick={onClose}
            />
          </header>
          <Tabs
            className="teacher-student-detail__tabs"
            defaultActiveKey={initialTab}
            destroyOnHidden
            onChange={(tab) => {
              if (!detail) return;
              logger.info("popup.tab.changed", {
                classId: detail.classId,
                studentId: detail.studentId,
                tab,
              });
            }}
            items={[
              {
                key: "overview",
                icon: <HomeOutlined />,
                label: "Tổng quan",
                children: (
                  <StudentOverviewTab
                    classId={detail.classId}
                    studentId={detail.studentId}
                    joinedAt={detail.joinedAt}
                    attendanceCounts={attendanceCounts}
                  />
                ),
              },
              {
                key: "progress",
                icon: <BarChartOutlined />,
                label: "Quá trình học tập",
                children: (
                  <StudentProgressTabContainer
                    classId={detail.classId}
                    studentId={detail.studentId}
                    joinedAt={detail.joinedAt}
                    attendanceCounts={attendanceCounts}
                  />
                ),
              },
              {
                key: "path",
                icon: <NodeIndexOutlined />,
                label: "Lộ trình",
                children: (
                  <TeacherLearningPathTab
                    key={`${detail.classId}:${detail.studentId}`}
                    classId={detail.classId}
                    studentId={detail.studentId}
                    studentName={detail.fullName}
                  />
                ),
              },
              {
                key: "notes",
                icon: <FileTextOutlined />,
                label: "Ghi chú",
                children: (
                  <StudentNotesTab
                    key={`${detail.classId}:${detail.studentId}`}
                    classId={detail.classId}
                    studentId={detail.studentId}
                  />
                ),
              },
            ]}
          />
        </>
      )}
    </Modal>
  );
}
