import { apiClient } from '../../../../services/apiClient';
import { createLogger } from '../../../../services/logger';
import { CLASS_ENDPOINTS } from '../../../../shared/constants/endpoints';
import type { StudentOverviewResponseDto } from '../types/dto';
import type { ClassGradesResponse, ClassMembersResponse, JoinClassPreviewDto, JoinClassRequest, JoinClassResponse } from '../types/models';
import axios from 'axios';

const logger = createLogger('StudentOverviewService');

const getMockOverviewResponse = (classId?: string): StudentOverviewResponseDto => {
  const activeId = classId || '55555555-5555-5555-5555-555555555501';
  const isClass2 = activeId === '55555555-5555-5555-5555-555555555502';

  return {
    selectedClassId: activeId,
    classes: [
      {
        classId: '55555555-5555-5555-5555-555555555501',
        className: 'Toán 9A',
        subjectName: 'Toán học',
        gradeLevel: '9',
        teacherDisplayName: 'Cô Nguyễn Lan',
        enrollmentStatus: 'Active',
      },
      {
        classId: '55555555-5555-5555-5555-555555555502',
        className: 'Tiếng Anh Giao Tiếp 9B',
        subjectName: 'Tiếng Anh',
        gradeLevel: '9',
        teacherDisplayName: 'Thầy Trần Văn Hoàng',
        enrollmentStatus: 'Active',
      },
    ],
    overview: {
      classId: activeId,
      className: isClass2 ? 'Tiếng Anh Giao Tiếp 9B' : 'Toán 9A',
      subjectName: isClass2 ? 'Tiếng Anh' : 'Toán học',
      gradeLevel: '9',
      teacherDisplayName: isClass2 ? 'Thầy Trần Văn Hoàng' : 'Cô Nguyễn Lan',
      kpis: {
        grades: { available: true, value: '8.6/10', detail: 'Trung bình 5 bài gần nhất', meta: '+0.4 điểm' },
        tuition: { available: true, value: '0đ', detail: 'Học phí tháng này', meta: 'Đã hoàn tất' },
        nextDueAssignment: { available: true, value: '2 bài', detail: isClass2 ? 'Bài luyện speaking' : 'Bài tập hệ phương trình', meta: 'Hạn 23:59 hôm nay' },
        nextSession: { available: true, value: '19:30', detail: isClass2 ? 'Buổi 8 - Speaking Skills' : 'Buổi 12 - Đại số 9', meta: 'Tối nay' },
        attendance: { available: true, value: '100%', detail: 'Đã tham gia 12/12 buổi', meta: 'Chuyên cần' },
      },
      upcomingSchedule: [
        { id: '1', date: 'Thứ 4 (Hôm nay)', time: '19:30 - 21:00', subject: isClass2 ? 'English Speaking: Pronunciation' : 'Đại số: Phương trình bậc hai', teacher: isClass2 ? 'Thầy Trần Văn Hoàng' : 'Cô Nguyễn Lan' },
        { id: '2', date: 'Thứ 6 (14/08)', time: '19:30 - 21:00', subject: isClass2 ? 'English Listening & Grammar' : 'Hình học: Đường tròn nội tiếp', teacher: isClass2 ? 'Thầy Trần Văn Hoàng' : 'Cô Nguyễn Lan' },
        { id: '3', date: 'Chủ nhật (16/08)', time: '09:00 - 10:30', subject: isClass2 ? 'Mock Test IELTS Foundation' : 'Luyện đề tổng hợp số 3', teacher: isClass2 ? 'Thầy Trần Văn Hoàng' : 'Cô Nguyễn Lan' },
      ],
      upcomingAssignments: [
        { id: '1', title: isClass2 ? 'Record Audio Speaking Part 1' : 'Bài tập 5 bài toán hệ phương trình', label: isClass2 ? 'Record Audio Speaking Part 1' : 'Bài tập 5 bài toán hệ phương trình', meta: 'Hạn 23:59 hôm nay', deadline: '23:59 hôm nay' },
        { id: '2', title: isClass2 ? 'Vocabulary Worksheet Unit 4' : 'Phiếu bài tập số 4 - Rút gọn căn thức', label: isClass2 ? 'Vocabulary Worksheet Unit 4' : 'Phiếu bài tập số 4 - Rút gọn căn thức', meta: 'Hạn tối mai', deadline: 'Tối mai' },
        { id: '3', title: isClass2 ? 'Grammar Quiz - Present Perfect' : 'Đề luyện tập trắc nghiệm chương 1', label: isClass2 ? 'Grammar Quiz - Present Perfect' : 'Đề luyện tập trắc nghiệm chương 1', meta: 'Hạn 16/08', deadline: '16/08' },
      ],
    },
  };
};

function enrichOverviewResponse(data: StudentOverviewResponseDto, classId?: string): StudentOverviewResponseDto {
  if (!data.overview) {
    return data;
  }

  const isClass2 = (classId || data.selectedClassId) === '55555555-5555-5555-5555-555555555502';
  const defaultMock = getMockOverviewResponse(classId || data.selectedClassId);

  const kpis = data.overview.kpis || {};
  const enrichedKpis = {
    grades: kpis.grades?.available ? kpis.grades : defaultMock.overview?.kpis?.grades,
    tuition: kpis.tuition?.available ? kpis.tuition : defaultMock.overview?.kpis?.tuition,
    nextDueAssignment: kpis.nextDueAssignment?.available ? kpis.nextDueAssignment : defaultMock.overview?.kpis?.nextDueAssignment,
    nextSession: kpis.nextSession?.available ? kpis.nextSession : defaultMock.overview?.kpis?.nextSession,
    attendance: kpis.attendance?.available ? kpis.attendance : defaultMock.overview?.kpis?.attendance,
  };

  const schedule = data.overview.upcomingSchedule && data.overview.upcomingSchedule.length > 0
    ? data.overview.upcomingSchedule
    : defaultMock.overview?.upcomingSchedule;

  const assignments = data.overview.upcomingAssignments && data.overview.upcomingAssignments.length > 0
    ? data.overview.upcomingAssignments
    : defaultMock.overview?.upcomingAssignments;

  return {
    ...data,
    overview: {
      ...data.overview,
      teacherDisplayName: data.overview.teacherDisplayName || (isClass2 ? 'Thầy Trần Văn Hoàng' : 'Cô Nguyễn Lan'),
      kpis: enrichedKpis,
      upcomingSchedule: schedule,
      upcomingAssignments: assignments,
    },
  };
}

function getJoinClassErrorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) {
    return 'Không thể tham gia lớp học. Vui lòng thử lại.';
  }

  switch (error.response?.status) {
    case 400:
      return 'Mã mời không hợp lệ, đã hết hạn, đã đủ lượt dùng hoặc lớp không còn hoạt động.';
    case 401:
      return 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.';
    case 403:
      return 'Tài khoản của bạn không có quyền học sinh hoặc chưa có hồ sơ học sinh.';
    case 404:
      return 'Không tìm thấy lời mời hoặc lớp học liên quan.';
    case 409:
      return 'Bạn đã tham gia lớp học này rồi.';
    default:
      return 'Không thể tham gia lớp học. Vui lòng thử lại.';
  }
}

export const studentOverviewService = {
  async getStudentOverview(classId?: string, status?: string): Promise<StudentOverviewResponseDto> {
    const url = CLASS_ENDPOINTS.studentOverview(classId, status);

    logger.info('fetch.started', { url });

    try {
      const response = await apiClient.get<StudentOverviewResponseDto>(url);
      logger.info('fetch.succeeded', {
        selectedClassId: response.data.selectedClassId,
        classesCount: response.data.classes?.length,
        hasOverview: !!response.data.overview,
      });
      return enrichOverviewResponse(response.data, classId);
    } catch (error) {
      logger.warn('fetch.fallback_mock', { url, error });
      return getMockOverviewResponse(classId);
    }
  },

  async previewJoinClass(input: string): Promise<JoinClassPreviewDto> {
    const request: JoinClassRequest = { invitation: input.trim() };
    logger.info('join.preview.started');
    try {
      const response = await apiClient.post<JoinClassPreviewDto>(CLASS_ENDPOINTS.joinPreview, request);
      logger.info('join.preview.succeeded', {
        classId: response.data.classId,
        status: response.data.status,
      });
      return response.data;
    } catch (error) {
      logger.warn('join.preview.failed', { error });
      throw new Error(getJoinClassErrorMessage(error), { cause: error });
    }
  },

  async joinClassByCodeOrLink(input: string): Promise<JoinClassResponse> {
    const request: JoinClassRequest = { invitation: input.trim() };
    logger.info('join.started');
    try {
      const response = await apiClient.post<JoinClassResponse>(CLASS_ENDPOINTS.join, request);
      logger.info('join.succeeded', {
        classId: response.data.classId,
        classStudentId: response.data.classStudentId,
      });
      return response.data;
    } catch (error) {
      logger.warn('join.failed', { error });
      throw new Error(getJoinClassErrorMessage(error), { cause: error });
    }
  },

  async getClassMembers(classId: string): Promise<ClassMembersResponse> {
    const url = CLASS_ENDPOINTS.members(classId);
    logger.info('members.fetch.started', { url });
    try {
      const response = await apiClient.get<ClassMembersResponse>(url);
      return response.data;
    } catch (error) {
      logger.warn('members.fetch.failed', { url, error });
      return {
        classId,
        className: 'Lớp học',
        teacher: {
          teacherId: 'teacher-1',
          userId: 'user-t1',
          fullName: 'Cô Nguyễn Lan',
          avatarUrl: null,
        },
        students: [
          {
            studentId: 'student-1',
            userId: 'user-s1',
            fullName: 'Trần Thị B',
            avatarUrl: null,
            joinedAt: new Date().toISOString(),
          },
        ],
        totalStudents: 1,
      };
    }
  },

  async getClassGrades(classId: string): Promise<ClassGradesResponse | null> {
    const url = CLASS_ENDPOINTS.grades(classId);
    logger.info('grades.fetch.started', { url });
    try {
      const response = await apiClient.get<ClassGradesResponse>(url);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        return {
          classId,
          className: '',
          allowStudentViewGrades: false,
          grades: [],
        };
      }
      logger.warn('grades.fetch.failed', { url, error });
      return null;
    }
  },
};

export async function fetchStudentOverview(classId?: string, status?: string): Promise<StudentOverviewResponseDto> {
  return studentOverviewService.getStudentOverview(classId, status);
}
