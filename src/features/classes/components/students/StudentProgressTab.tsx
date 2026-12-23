import {
  CalendarOutlined,
  CheckOutlined,
  CloseOutlined,
  FileTextOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { Alert, Button, Spin, Tooltip } from "antd";
import type {
  SessionAttendanceStatus,
  StudentLearningProcessController,
  StudentProgressAssignment,
} from "@/features/classes/types/studentProgress.types";
import {
  formatAssessmentScore,
  formatCorrectRate,
  labelThinkingLevel,
} from "@/features/classes/utils/studentAssessmentPresentation";
import { formatProgressDate } from "@/features/classes/utils/studentProgress.utils";
import type { ThinkingLevel } from "@/features/classes/types/studentAssessment.types";

const THINKING_LEVELS: { key: ThinkingLevel; tone: string }[] = [
  { key: "Remember", tone: "remember" },
  { key: "Understand", tone: "understand" },
  { key: "Apply", tone: "apply" },
];

const ATTENDANCE_LABEL: Record<SessionAttendanceStatus, string> = {
  Present: "Đi học",
  Absent: "Nghỉ",
  Unknown: "Chưa điểm danh",
};

function UnavailableValue({ label = "—" }: { label?: string }) {
  return (
    <Tooltip title="Chưa có dữ liệu">
      <span className="teacher-student-progress__dim" aria-label="Chưa có dữ liệu">
        {label}
      </span>
    </Tooltip>
  );
}

function AssignmentGradeLabels({ assignment }: { assignment: StudentProgressAssignment }) {
  if (assignment.gradingStatus === "Loading") {
    return <Spin size="small" />;
  }
  if (assignment.gradingStatus === "Error") {
    return <UnavailableValue label="Lỗi tải" />;
  }
  if (assignment.gradingStatus === "Ungraded") {
    return (
      <>
        <UnavailableValue label="Chưa chấm" />
        <UnavailableValue label="—/10" />
      </>
    );
  }
  return (
    <>
      <span className="teacher-student-progress__graded">Đã chấm</span>
      <strong>{formatAssessmentScore(assignment.score)}/10</strong>
    </>
  );
}

function AttendancePill({ status }: { status: SessionAttendanceStatus | null }) {
  if (!status) return null;
  return (
    <span className={`teacher-student-progress__pill teacher-student-progress__pill--${status.toLowerCase()}`}>
      {status === "Absent" ? <CloseOutlined /> : <CheckOutlined />}
      {ATTENDANCE_LABEL[status]}
    </span>
  );
}

/** Table cell: green tick when present, red cross when absent, dash while the session is not finished. */
function AttendanceMark({ status }: { status: SessionAttendanceStatus }) {
  if (status === "Unknown") return <UnavailableValue />;
  const present = status === "Present";
  return (
    <Tooltip title={ATTENDANCE_LABEL[status]}>
      <span
        className={`teacher-student-progress__mark teacher-student-progress__mark--${present ? "present" : "absent"}`}
        role="img"
        aria-label={ATTENDANCE_LABEL[status]}
      >
        {present ? <CheckOutlined /> : <CloseOutlined />}
      </span>
    </Tooltip>
  );
}

export function StudentProgressTab({ flow }: { flow: StudentLearningProcessController }) {
  const attendance = flow.attendance;

  return (
    <div className="teacher-student-progress">
      <section className="teacher-student-progress__card" aria-label="Điểm danh">
        <h3><CalendarOutlined /> Điểm danh</h3>
        {attendance ? (
          <>
            <div
              className="teacher-student-progress__ring"
              style={{ ["--percent" as string]: `${attendance.percent}%` }}
              aria-label={`Đi học ${attendance.percent}%`}
            >
              <span>
                <strong>{attendance.percent}%</strong>
                <small>{attendance.presentSessions}/{attendance.completedSessions} buổi</small>
              </span>
            </div>
            <ul className="teacher-student-progress__legend">
              <li>
                <i className="is-present" />
                <span>Đi học</span>
                <b>{attendance.presentSessions} buổi</b>
                <b>{attendance.percent}%</b>
              </li>
              <li>
                <i className="is-absent" />
                <span>Nghỉ</span>
                <b>{attendance.absentSessions} buổi</b>
                <b>
                  {attendance.completedSessions === 0
                    ? 0
                    : Math.round((attendance.absentSessions / attendance.completedSessions) * 100)}
                  %
                </b>
              </li>
            </ul>
          </>
        ) : (
          <UnavailableValue label="Chưa có dữ liệu" />
        )}
      </section>

      <section className="teacher-student-progress__card teacher-student-progress__sessions" aria-label="Danh sách buổi học">
        <h3><UnorderedListOutlined /> Danh sách buổi học ({flow.sessions.length})</h3>
        <Tooltip title="Chưa có dữ liệu">
          <div className="teacher-student-progress__filters" aria-label="Lọc buổi học">
            {["Tất cả buổi", "Có bài tập", "Không có bài tập"].map((label, index) => (
              <button key={label} type="button" disabled className={index === 0 ? "is-active" : ""}>
                {label}
              </button>
            ))}
          </div>
        </Tooltip>
        {flow.isLoadingSessions ? <Spin /> : null}
        {flow.sessionsError ? (
          <Alert
            type="error"
            showIcon
            message={flow.sessionsError.message}
            action={<Button size="small" onClick={flow.retrySessions}>Thử lại</Button>}
          />
        ) : null}
        {!flow.isLoadingSessions && !flow.sessionsError && flow.sessions.length === 0 ? (
          <p className="teacher-student-progress__empty">Chưa có buổi học nào trong thời gian học tại lớp.</p>
        ) : null}
        {flow.sessions.length > 0 ? (
          <div className="teacher-student-progress__table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ngày học</th>
                  <th>Buổi</th>
                  <th>Nội dung</th>
                  <th>Điểm danh</th>
                </tr>
              </thead>
              <tbody>
                {flow.sessions.map((session) => {
                  const selected = session.sessionId === flow.selectedSessionId;
                  return (
                    <tr
                      key={session.sessionId}
                      className={selected ? "is-selected" : ""}
                      aria-selected={selected}
                      onClick={() => flow.selectSession(session.sessionId)}
                    >
                      <td>{formatProgressDate(session.startDateTime)}</td>
                      <td>Buổi {session.number}</td>
                      <td className="teacher-student-progress__title-cell">
                        {session.lessonTitle ? (
                          <Tooltip title={session.lessonTitle}>
                            <span>{session.lessonTitle}</span>
                          </Tooltip>
                        ) : (
                          <UnavailableValue />
                        )}
                      </td>
                      <td><AttendanceMark status={session.attendanceStatus} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section className="teacher-student-progress__detail" aria-label="Chi tiết buổi học">
        {!flow.selectedSession ? (
          <div className="teacher-student-progress__hint">
            <span><FileTextOutlined /></span>
            <strong>Chọn một buổi học để xem chi tiết bài tập.</strong>
          </div>
        ) : flow.isLoadingSession ? (
          <div className="teacher-student-progress__hint"><Spin /></div>
        ) : flow.sessionError ? (
          <Alert
            type="error"
            showIcon
            message={flow.sessionError.message}
            action={<Button size="small" onClick={flow.retrySession}>Thử lại</Button>}
          />
        ) : (
          <>
            <article className="teacher-student-progress__card">
              <header>
                <h3><CalendarOutlined /> {flow.lessonTitle || `Buổi ${flow.selectedSession.number}`}</h3>
                <AttendancePill status={flow.attendanceStatus} />
              </header>
              <p>Buổi {flow.selectedSession.number} · {formatProgressDate(flow.selectedSession.startDateTime)}</p>
            </article>
            <article className="teacher-student-progress__card">
              <h3><UnorderedListOutlined /> Bài tập trong buổi ({flow.assignments.length})</h3>
              {flow.assignments.length === 0 ? (
                <p className="teacher-student-progress__empty">Buổi này chưa có bài tập.</p>
              ) : (
                <ul className="teacher-student-progress__assignments">
                  {flow.assignments.map((assignment) => {
                    const selected = assignment.assignmentId === flow.selectedAssignmentId;
                    return (
                      <li key={assignment.assignmentId}>
                        <button
                          type="button"
                          className={selected ? "is-selected" : ""}
                          aria-pressed={selected}
                          onClick={() => flow.selectAssignment(assignment.assignmentId)}
                        >
                          <strong>{assignment.title}</strong>
                          <AssignmentGradeLabels assignment={assignment} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>
            {flow.selectedAssignment ? (
              <article className="teacher-student-progress__card">
                <h3><FileTextOutlined /> Chi tiết bài tập</h3>
                <div className="teacher-student-progress__assignment-head">
                  <strong>{flow.selectedAssignment.title}</strong>
                  <AssignmentGradeLabels assignment={flow.selectedAssignment} />
                </div>
                <div className="teacher-student-progress__topics">
                  {flow.selectedAssignment.gradingStatus === "Graded"
                  && flow.selectedAssignment.topics.length > 0 ? (
                    <ul>
                      {flow.selectedAssignment.topics.map((topic) => (
                        <li key={topic.topicName}>
                          <span>{topic.topicName}</span>
                          <b>{formatCorrectRate(topic.correctRate)}</b>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <UnavailableValue label="Chủ đề" />
                  )}
                </div>
                <h4>Mức độ tư duy</h4>
                <ul className="teacher-student-progress__levels">
                  {THINKING_LEVELS.map((level) => {
                    const row = flow.selectedAssignment?.thinkingLevels.find(
                      (item) => item.level === level.key,
                    );
                    return (
                      <li key={level.key}>
                        <span>{labelThinkingLevel(level.key)}</span>
                        <i
                          className={`teacher-student-progress__bar teacher-student-progress__bar--${level.tone}`}
                          style={{
                            width:
                              row?.correctRate == null
                                ? "0%"
                                : `${Math.round(row.correctRate * 100)}%`,
                          }}
                        />
                        {row ? (
                          <strong>{formatCorrectRate(row.correctRate)}</strong>
                        ) : (
                          <UnavailableValue />
                        )}
                      </li>
                    );
                  })}
                </ul>
                <h4>Nhận xét của giáo viên</h4>
                {flow.selectedAssignment.teacherComment ? (
                  <p>{flow.selectedAssignment.teacherComment}</p>
                ) : (
                  <UnavailableValue label="Chưa có dữ liệu" />
                )}
              </article>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
