import axios from "axios";
import { apiClient } from "@/services/api/apiClient";
import { classEndpoints } from "./classEndpoints";
import { TeacherStudentListApiError } from "../types/classStudent.errors";
import type { SessionAttendanceStatus } from "../types/studentProgress.types";

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function mapStatus(value: unknown): SessionAttendanceStatus {
  if (value === "Present" || value === "Absent") return value;
  if (value === null) return "Unknown";
  throw new TeacherStudentListApiError("Trạng thái điểm danh không hợp lệ.");
}

function mapAttendanceError(error: unknown) {
  if (error instanceof TeacherStudentListApiError) return error;
  if (!axios.isAxiosError(error)) {
    return new TeacherStudentListApiError("Không thể tải điểm danh của buổi học. Vui lòng thử lại.");
  }
  const status = error.response?.status;
  if (status === 401) {
    return new TeacherStudentListApiError("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.", status);
  }
  if (status === 403) {
    return new TeacherStudentListApiError("Bạn không có quyền xem điểm danh buổi học này.", status);
  }
  if (status === 404) {
    return new TeacherStudentListApiError("Không tìm thấy phiếu điểm danh của buổi học.", status);
  }
  return new TeacherStudentListApiError("Không thể tải điểm danh của buổi học. Vui lòng thử lại.", status);
}

export async function getStudentSessionAttendance(
  sessionId: string,
  studentId: string,
): Promise<SessionAttendanceStatus> {
  try {
    const response = await apiClient.get<unknown>(classEndpoints.sessionAttendance(sessionId));
    const data = asRecord(response.data);
    const students = data?.students;
    if (!Array.isArray(students)) {
      throw new TeacherStudentListApiError("Phản hồi điểm danh không hợp lệ.");
    }
    const row = students
      .map(asRecord)
      .find((item) => item?.studentId === studentId);
    if (!row) {
      throw new TeacherStudentListApiError("Không tìm thấy học viên trong phiếu điểm danh của buổi này.", 404);
    }
    return mapStatus(row.status);
  } catch (error) {
    throw mapAttendanceError(error);
  }
}
