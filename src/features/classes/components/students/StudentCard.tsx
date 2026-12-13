import { useState } from "react";
import {
  FileTextOutlined,
  MoreOutlined,
  SwapOutlined,
  UserDeleteOutlined,
} from "@ant-design/icons";
import { Button, Dropdown, Popconfirm, Tooltip } from "antd";
import { resolveAvatarUrl } from "@/shared/utils/avatar";
import type { PendingStudentActionHandlers, TeacherStudentRow } from "@/features/classes/types/classStudent.types";
import {
  academicLevelCssModifier,
  formatAssessmentScore,
  labelAcademicLevel,
  labelAttentionReason,
} from "@/features/classes/utils/studentAssessmentPresentation";
import { getAvatarTone } from "@/features/classes/utils/class.utils";

export function MetricUnavailable() {
  return (
    <Tooltip title="Chưa có dữ liệu">
      <span
        className="teacher-student-list__unavailable"
        aria-label="Chưa có dữ liệu"
        onClick={(event) => event.stopPropagation()}
      >
        —
      </span>
    </Tooltip>
  );
}

export function StudentAcademicLevel({ student }: { student: TeacherStudentRow }) {
  if (!student.academicLevel) return <span className="teacher-student-list__dash">—</span>;
  const modifier = academicLevelCssModifier(student.academicLevel);
  return (
    <span className={`teacher-student-list__level teacher-student-list__level--${modifier}`}>
      {labelAcademicLevel(student.academicLevel)}
    </span>
  );
}

export function StudentAverageScore({ student }: { student: TeacherStudentRow }) {
  if (student.averageScore == null) return <span className="teacher-student-list__dash">—</span>;
  return <span className="teacher-student-list__score">{formatAssessmentScore(student.averageScore)}</span>;
}

export function StudentAttentionReasons({ student }: { student: TeacherStudentRow }) {
  if (student.attentionReasons.length === 0) {
    return <span className="teacher-student-list__attention-none">Không</span>;
  }
  return (
    <span className="teacher-student-list__attention-chips">
      {student.attentionReasons.map((reason) => (
        <span key={reason} className={`teacher-student-list__attention-chip teacher-student-list__attention-chip--${reason.toLowerCase()}`}>
          {labelAttentionReason(reason)}
        </span>
      ))}
    </span>
  );
}

export function StudentNoteIndicator({
  student,
  onOpenNotes,
}: {
  student: TeacherStudentRow;
  onOpenNotes?: (studentId: string) => void;
}) {
  if (!student.hasNote) return <span className="teacher-student-list__dash">—</span>;
  return (
    <Button
      type="text"
      className="teacher-student-list__note-button"
      aria-label={`Xem ghi chú của ${student.fullName}`}
      icon={<FileTextOutlined />}
      onClick={(event) => {
        event.stopPropagation();
        onOpenNotes?.(student.studentId);
      }}
      onKeyDown={(event) => event.stopPropagation()}
    />
  );
}

export function StudentStatus({ student }: { student: TeacherStudentRow }) {
  return (
    <span
      className={`teacher-student-list__status teacher-student-list__status--${student.enrollmentStatus.toLowerCase()}`}
    >
      {student.enrollmentLabel}
    </span>
  );
}

export function StudentIdentity({ student }: { student: TeacherStudentRow }) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatarSrc = resolveAvatarUrl(student.avatarUrl);
  const showPhoto = Boolean(avatarSrc) && !imgFailed;

  return (
    <div className="teacher-student-list__identity">
      {showPhoto ? (
        <img src={avatarSrc!} alt="" onError={() => setImgFailed(true)} />
      ) : (
        <span
          aria-hidden="true"
          className={`teacher-student-list__avatar--tone-${getAvatarTone(student.studentId)}`}
        >
          {student.initials}
        </span>
      )}
      <div>
        <strong>{student.fullName}</strong>
        <small>{student.email}</small>
      </div>
    </div>
  );
}

export function PendingStudentActions({
  student,
  actions,
}: {
  student: TeacherStudentRow;
  actions: PendingStudentActionHandlers;
}) {
  const isProcessing = actions.processingStudentIds.has(student.studentId);
  return (
    <div
      className="teacher-student-list__pending-actions"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <span className="teacher-student-list__pending-hint">Đang chờ bạn duyệt vào lớp</span>
      <Popconfirm
        title={`Từ chối yêu cầu của ${student.fullName}?`}
        okText="Từ chối"
        cancelText="Hủy"
        okButtonProps={{ danger: true }}
        onConfirm={() => actions.onReject(student)}
        disabled={isProcessing}
      >
        <Button size="small" danger disabled={isProcessing}>
          Từ chối
        </Button>
      </Popconfirm>
      <Button
        size="small"
        type="primary"
        loading={isProcessing}
        onClick={() => actions.onApprove(student)}
      >
        Duyệt
      </Button>
    </div>
  );
}

interface StudentActionsProps {
  student: TeacherStudentRow;
  onOpenChangeClass: (student: TeacherStudentRow) => void;
  onOpenRemoveStudent: (student: TeacherStudentRow) => void;
  onOpenTuitionDates?: (student: TeacherStudentRow) => void;
}

export function StudentRowActions({
  student,
  onOpenChangeClass,
  onOpenRemoveStudent,
  onOpenTuitionDates,
}: StudentActionsProps) {
  return (
    <Dropdown
      menu={{
        items: [
          ...(onOpenTuitionDates ? [{
            key: "tuition-dates",
            label: "Ngày tính học phí",
            onClick: (info: { domEvent: { stopPropagation: () => void; preventDefault: () => void } }) => {
              info.domEvent.stopPropagation();
              info.domEvent.preventDefault();
              onOpenTuitionDates(student);
            },
          }] : []),
          {
            key: "change-class",
            icon: <SwapOutlined />,
            label: "Đổi lớp",
            onClick: (info) => {
              info.domEvent.stopPropagation();
              info.domEvent.preventDefault();
              onOpenChangeClass(student);
            },
          },
          {
            key: "remove-student",
            icon: <UserDeleteOutlined />,
            label: "Xóa khỏi lớp",
            danger: true,
            onClick: (info) => {
              info.domEvent.stopPropagation();
              info.domEvent.preventDefault();
              onOpenRemoveStudent(student);
            },
          },
        ],
      }}
      trigger={["click"]}
      placement="bottomRight"
    >
      <Button
        type="text"
        className="teacher-student-list__row-action"
        aria-label={`Thao tác với ${student.fullName}`}
        icon={<MoreOutlined />}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      />
    </Dropdown>
  );
}

interface StudentCardProps extends StudentActionsProps {
  onOpen: (studentId: string) => void;
  onOpenNotes?: (studentId: string) => void;
  pendingActions?: PendingStudentActionHandlers;
}

export function StudentCard({
  student,
  onOpen,
  onOpenNotes,
  onOpenChangeClass,
  onOpenRemoveStudent,
  onOpenTuitionDates,
  pendingActions,
}: StudentCardProps) {
  if (student.enrollmentStatus === "Pending" && pendingActions) {
    return (
      <div className="teacher-student-list__grid-card-wrap">
        <div className="teacher-student-list__grid-card teacher-student-list__grid-card--pending">
          <StudentIdentity student={student} />
          <div className="teacher-student-list__grid-meta">
            <StudentStatus student={student} />
          </div>
          <PendingStudentActions student={student} actions={pendingActions} />
        </div>
      </div>
    );
  }
  return (
    <div className="teacher-student-list__grid-card-wrap">
      <button
        type="button"
        className="teacher-student-list__grid-card"
        aria-label={`Xem chi tiết ${student.fullName}`}
        onClick={() => onOpen(student.studentId)}
      >
        <StudentIdentity student={student} />
        <div className="teacher-student-list__grid-meta">
          <StudentStatus student={student} />
        </div>
        <div className="teacher-student-list__grid-metrics">
          <span>
            Học lực <StudentAcademicLevel student={student} />
          </span>
          <span>
            Điểm TB <StudentAverageScore student={student} />
          </span>
          <span>
            Cần chú ý <StudentAttentionReasons student={student} />
          </span>
          <span>
            Ghi chú <StudentNoteIndicator student={student} onOpenNotes={onOpenNotes} />
          </span>
        </div>
      </button>
      <div className="teacher-student-list__grid-card-action">
        <StudentRowActions
          student={student}
          onOpenChangeClass={onOpenChangeClass}
          onOpenRemoveStudent={onOpenRemoveStudent}
          onOpenTuitionDates={onOpenTuitionDates}
        />
      </div>
    </div>
  );
}
