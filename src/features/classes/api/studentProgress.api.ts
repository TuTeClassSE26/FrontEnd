import axios from "axios";
import { apiClient } from "@/services/api/apiClient";
import { classEndpoints } from "./classEndpoints";
import { TeacherStudentListApiError } from "../types/classStudent.errors";
import type { SessionAttendanceStatus, StudentProgressSessionRow } from "../types/studentProgress.types";

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function mapStatus(value: unknown): SessionAttendanceStatus {
  if (value === "Present" || value === "Absent") return value;
  return "Unknown";
}

function mapSessionsError(error: unknown) {
  if (error instanceof TeacherStudentListApiError) return error;
  if (!axios.isAxiosError(error)) {
    return new TeacherStudentListApiError("Không thể tải danh sách buổi học. Vui lòng thử lại.");
  }
  const status = error.response?.status;
  if (status === 401) {
    return new TeacherStudentListApiError("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.", status);
  }
  if (status === 403) {
    return new TeacherStudentListApiError("Bạn không có quyền xem quá trình học của học viên này.", status);
  }
  if (status === 404) {
    return new TeacherStudentListApiError("Không tìm thấy học viên trong lớp.", status);
  }
  return new TeacherStudentListApiError("Không thể tải danh sách buổi học. Vui lòng thử lại.", status);
}

/** Sessions of the class with this student's attendance (finished + not present = Absent) and lesson title. */
export async function getStudentProgressSessions(
  classId: string,
  studentId: string,
): Promise<StudentProgressSessionRow[]> {
  try {
    const response = await apiClient.get<unknown>(classEndpoints.studentProgressSessions(classId, studentId));
    if (!Array.isArray(response.data)) {
      throw new TeacherStudentListApiError("Phản hồi danh sách buổi học không hợp lệ.");
    }
    return response.data.flatMap((item) => {
      const row = asRecord(item);
      if (!row || typeof row.sessionId !== "string" || typeof row.startDateTime !== "string") return [];
      const title = typeof row.lessonTitle === "string" ? row.lessonTitle.trim() : "";
      return [{
        sessionId: row.sessionId,
        startDateTime: row.startDateTime,
        attendanceStatus: mapStatus(row.attendanceStatus),
        lessonTitle: title || null,
      }];
    });
  } catch (error) {
    throw mapSessionsError(error);
  }
}
