import {
  StudentAcademicLevel,
  StudentAttentionReasons,
  StudentAverageScore,
  StudentIdentity,
  PendingStudentActions,
  StudentNoteIndicator,
  StudentRowActions,
  StudentStatus,
} from "@/features/classes/components/students/StudentCard";
import type { PendingStudentActionHandlers, TeacherStudentRow } from "@/features/classes/types/classStudent.types";

interface StudentTableProps {
  students: TeacherStudentRow[];
  onOpen: (studentId: string) => void;
  onOpenNotes?: (studentId: string) => void;
  onOpenChangeClass: (student: TeacherStudentRow) => void;
  onOpenRemoveStudent: (student: TeacherStudentRow) => void;
  onOpenTuitionDates?: (student: TeacherStudentRow) => void;
  pendingActions?: PendingStudentActionHandlers;
}

export function StudentTable({
  students,
  onOpen,
  onOpenNotes,
  onOpenChangeClass,
  onOpenRemoveStudent,
  onOpenTuitionDates,
  pendingActions,
}: StudentTableProps) {
  const openOnKeyboard = (
    event: React.KeyboardEvent<HTMLTableRowElement>,
    studentId: string,
  ) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onOpen(studentId);
  };

  return (
    <div className="teacher-student-list__table-wrap">
      <table>
        <thead>
          <tr>
            <th>Học viên</th>
            <th className="teacher-student-list__metric-column">Trạng thái</th>
            <th className="teacher-student-list__metric-column">Học lực</th>
            <th className="teacher-student-list__metric-column">Điểm TB</th>
            <th className="teacher-student-list__metric-column">Cần chú ý</th>
            <th className="teacher-student-list__note-column">Ghi chú</th>
            <th
              className="teacher-student-list__actions-column"
              aria-label="Thao tác"
            />
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr
              key={student.studentId}
              tabIndex={0}
              role="button"
              aria-label={`Xem chi tiết ${student.fullName}`}
              onClick={() => onOpen(student.studentId)}
              onKeyDown={(event) => openOnKeyboard(event, student.studentId)}
            >
              <td>
                <StudentIdentity student={student} />
              </td>
              <td className="teacher-student-list__metric-column">
                <StudentStatus student={student} />
              </td>
              {student.enrollmentStatus === "Pending" && pendingActions ? (
                <td colSpan={5} className="teacher-student-list__pending-cell">
                  <PendingStudentActions student={student} actions={pendingActions} />
                </td>
              ) : (
              <>
              <td className="teacher-student-list__metric-column">
                <StudentAcademicLevel student={student} />
              </td>
              <td className="teacher-student-list__metric-column">
                <StudentAverageScore student={student} />
              </td>
              <td className="teacher-student-list__metric-column">
                <StudentAttentionReasons student={student} />
              </td>
              <td className="teacher-student-list__note-column">
                <StudentNoteIndicator student={student} onOpenNotes={onOpenNotes} />
              </td>
              <td className="teacher-student-list__actions-column">
                <StudentRowActions
                  student={student}
                  onOpenChangeClass={onOpenChangeClass}
                  onOpenRemoveStudent={onOpenRemoveStudent}
                  onOpenTuitionDates={onOpenTuitionDates}
                />
              </td>
              </>
              )}
            </tr>
          ))}
          {students.length === 0 && (
            <tr>
              <td colSpan={7}>
                <div className="teacher-student-list__empty">
                  Không có học viên phù hợp với bộ lọc hiện tại.
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
