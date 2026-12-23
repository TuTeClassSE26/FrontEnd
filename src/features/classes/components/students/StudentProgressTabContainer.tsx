import { useStudentLearningProcess } from "@/features/classes/hooks/useStudentLearningProcess";
import type { AttendanceCounts } from "@/features/classes/types/classStudent.types";
import { StudentProgressTab } from "./StudentProgressTab";

export function StudentProgressTabContainer({
  classId,
  studentId,
  joinedAt,
  attendanceCounts,
}: {
  classId: string;
  studentId: string;
  joinedAt: string;
  attendanceCounts: AttendanceCounts | null;
}) {
  const flow = useStudentLearningProcess({ classId, studentId, joinedAt, attendanceCounts });
  return <StudentProgressTab flow={flow} />;
}
