import { describe, expect, it } from 'vitest';
import { normalizeTeacherStudentList } from '@/features/classes/api/classStudents.api';
import type { ClassStudentsListResponseDto } from '@/features/classes/types/classStudent.types';

const unavailable = { available: false };
const metrics = { attendance: unavailable, score: unavailable, homework: unavailable, fee: unavailable, insight: unavailable };

function item(studentId: string, fullName: string, enrollmentStatus: string) {
  return { studentId, fullName, email: `${studentId}@example.com`, enrollmentStatus, joinedAt: '2026-09-01T00:00:00Z', metrics };
}

describe('teacher student list with unexpected statuses', () => {
  it('skips rows with a status the list does not show instead of failing the whole page', () => {
    const response: ClassStudentsListResponseDto = {
      classId: 'class-1', className: 'Toán 11', page: 1, pageSize: 20, totalCount: 3,
      summary: { totalStudents: 1, activeCount: 1, inactiveCount: 0, avgAttendance: unavailable, avgScore: unavailable },
      items: [
        item('s-active', 'An Active', 'Active'),
        item('s-pending', 'Minh Pending', 'Pending'),
        item('s-rejected', 'Bình Rejected', 'Rejected'),
      ],
    };

    const data = normalizeTeacherStudentList(response);

    expect(data.items.map((row) => row.studentId)).toEqual(['s-active']);
    expect(data.items[0].enrollmentLabel).toBe('Đang học');
  });
});
