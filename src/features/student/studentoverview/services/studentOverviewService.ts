import { apiClient } from '../../../../services/apiClient';
import { createLogger } from '../../../../services/logger';
import { CLASS_ENDPOINTS } from '../../../../shared/constants/endpoints';
import type { StudentOverviewResponseDto } from '../types';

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
        teacherDisplayName: 'Nguyễn Lan',
        enrollmentStatus: 'Active',
      },
      {
        classId: '55555555-5555-5555-5555-555555555502',
        className: 'Tiếng Anh Giao Tiếp 9B',
        subjectName: 'Tiếng Anh',
        gradeLevel: '9',
        teacherDisplayName: 'Trần Văn Hoàng',
        enrollmentStatus: 'Active',
      },
    ],
    overview: {
      classId: activeId,
      className: isClass2 ? 'Tiếng Anh Giao Tiếp 9B' : 'Toán 9A',
      subjectName: isClass2 ? 'Tiếng Anh' : 'Toán học',
      gradeLevel: '9',
      teacherDisplayName: isClass2 ? 'Trần Văn Hoàng' : 'Nguyễn Lan',
      kpis: {
        grades: { available: true, value: '8.6/10', detail: 'Trung bình 5 bài gần nhất', meta: '+0.4 điểm' },
        tuition: { available: true, value: '0đ', detail: 'Học phí tháng này', meta: 'Đã hoàn tất' },
        nextDueAssignment: { available: true, value: '2 bài', detail: isClass2 ? 'Bài luyện speaking' : 'Bài tập hệ phương trình', meta: 'Hạn 23:59 hôm nay' },
        nextSession: { available: true, value: '19:30', detail: isClass2 ? 'Buổi 8 - Speaking Skills' : 'Buổi 12 - Đại số 9', meta: 'Tối nay' },
        attendance: { available: true, value: '100%', detail: 'Đã tham gia 12/12 buổi', meta: 'Chuyên cần' },
      },
      upcomingSchedule: [
        { id: '1', date: 'Thứ 4 (Hôm nay)', time: '19:30 - 21:00', subject: isClass2 ? 'English Speaking: Pronunciation' : 'Đại số: Phương trình bậc hai', teacher: isClass2 ? 'GV. Trần Văn Hoàng' : 'GV. Nguyễn Lan' },
        { id: '2', date: 'Thứ 6 (14/08)', time: '19:30 - 21:00', subject: isClass2 ? 'English Listening & Grammar' : 'Hình học: Đường tròn nội tiếp', teacher: isClass2 ? 'GV. Trần Văn Hoàng' : 'GV. Nguyễn Lan' },
        { id: '3', date: 'Chủ nhật (16/08)', time: '09:00 - 10:30', subject: isClass2 ? 'Mock Test IELTS Foundation' : 'Luyện đề tổng hợp số 3', teacher: isClass2 ? 'GV. Trần Văn Hoàng' : 'GV. Nguyễn Lan' },
      ],
      upcomingAssignments: [
        { id: '1', title: isClass2 ? 'Record Audio Speaking Part 1' : 'Bài tập 5 bài toán hệ phương trình', label: isClass2 ? 'Record Audio Speaking Part 1' : 'Bài tập 5 bài toán hệ phương trình', meta: 'Hạn 23:59 hôm nay', deadline: '23:59 hôm nay' },
        { id: '2', title: isClass2 ? 'Vocabulary Worksheet Unit 4' : 'Phiếu bài tập số 4 - Rút gọn căn thức', label: isClass2 ? 'Vocabulary Worksheet Unit 4' : 'Phiếu bài tập số 4 - Rút gọn căn thức', meta: 'Hạn tối mai', deadline: 'Tối mai' },
        { id: '3', title: isClass2 ? 'Grammar Quiz - Present Perfect' : 'Đề luyện tập trắc nghiệm chương 1', label: isClass2 ? 'Grammar Quiz - Present Perfect' : 'Đề luyện tập trắc nghiệm chương 1', meta: 'Hạn 16/08', deadline: '16/08' },
      ],
      studyPlan: {
        available: true,
        items: [
          { id: '1', text: isClass2 ? 'Practice 15 mins daily Shadowing' : 'Ôn tập lý thuyết hệ thức Vi-ét', completed: false },
          { id: '2', text: isClass2 ? 'Learn 20 new vocabularies' : 'Hoàn thành 3 bài tập hình đường tròn', completed: false },
          { id: '3', text: isClass2 ? 'Watch unit 3 review video' : 'Xem lại video bài giảng buổi 10', completed: true },
          { id: '4', text: isClass2 ? 'Prepare questions for Q&A session' : 'Chuẩn bị câu hỏi cho buổi thảo luận tới', completed: false },
        ],
      },
    },
  };
};

export const studentOverviewService = {
  async getStudentOverview(classId?: string): Promise<StudentOverviewResponseDto> {
    const url = CLASS_ENDPOINTS.studentOverview(classId);

    logger.info('fetch.started', { url });

    try {
      const response = await apiClient.get<StudentOverviewResponseDto>(url);
      logger.info('fetch.succeeded', {
        selectedClassId: response.data.selectedClassId,
        classesCount: response.data.classes?.length,
        hasOverview: !!response.data.overview,
      });
      return response.data;
    } catch (error) {
      logger.warn('fetch.fallback_mock', { url, error });
      return getMockOverviewResponse(classId);
    }
  },
};

export async function fetchStudentOverview(classId?: string): Promise<StudentOverviewResponseDto> {
  return studentOverviewService.getStudentOverview(classId);
}
