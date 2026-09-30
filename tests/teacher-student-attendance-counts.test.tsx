import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { normalizeTeacherStudentList } from '@/features/classes/api/classStudents.api';
import { StudentTable } from '@/features/classes/components/students/StudentTable';
import { StudentCard } from '@/features/classes/components/students/StudentCard';
import type { ClassStudentsListResponseDto } from '@/features/classes/types/classStudent.types';

const unavailable = { available: false };
function response(withCounts: boolean): ClassStudentsListResponseDto {
  return {
    classId: 'class-1', className: 'Toán 9A', page: 1, pageSize: 20, totalCount: 1,
    summary: { totalStudents: 1, activeCount: 1, inactiveCount: 0,
      avgAttendance: unavailable, avgScore: unavailable },
    items: [{ studentId: 'student-1', fullName: 'Nguyễn An', email: 'an@example.com',
      enrollmentStatus: 'Active', joinedAt: '2026-09-01T00:00:00Z',
      metrics: { attendance: unavailable, score: unavailable, homework: unavailable,
        fee: unavailable, insight: unavailable,
        ...(withCounts ? { attendanceCounts: { presentSessions: 19, completedSessions: 20 } } : {}) } }],
  };
}

describe('teacher student attendance counts', () => {
  it('renders the API counts in table and card views', () => {
    const student = normalizeTeacherStudentList(response(true)).items[0];
    const action = vi.fn();
    const { unmount } = render(<StudentTable students={[student]} onOpen={action}
      onOpenChangeClass={action} onOpenRemoveStudent={action} />);
    expect(screen.getByText('19/20')).toBeInTheDocument();
    unmount();
    render(<StudentCard student={student} onOpen={action}
      onOpenChangeClass={action} onOpenRemoveStudent={action} />);
    expect(screen.getByText('19/20')).toBeInTheDocument();
  });

  it('uses a dash when the older API has no counts', () => {
    const student = normalizeTeacherStudentList(response(false)).items[0];
    expect(student.metrics.attendanceCounts).toBeNull();
    const action = vi.fn();
    render(<StudentTable students={[student]} onOpen={action}
      onOpenChangeClass={action} onOpenRemoveStudent={action} />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('shows 0/0 before the student has any completed session', () => {
    const dto = response(true);
    const student = normalizeTeacherStudentList({ ...dto, items: dto.items?.map(item => ({
      ...item, metrics: { ...item.metrics, attendanceCounts: { presentSessions: 0, completedSessions: 0 } },
    })) }).items[0];
    const action = vi.fn();
    render(<StudentTable students={[student]} onOpen={action}
      onOpenChangeClass={action} onOpenRemoveStudent={action} />);
    expect(screen.getByText('0/0')).toBeInTheDocument();
  });
});
