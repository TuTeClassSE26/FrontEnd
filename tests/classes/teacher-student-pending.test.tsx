import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { normalizeTeacherStudentList } from '@/features/classes/api/classStudents.api';
import { StudentTable } from '@/features/classes/components/students/StudentTable';
import type { ClassStudentsListResponseDto } from '@/features/classes/types/classStudent.types';

const unavailable = { available: false };
const metrics = { attendance: unavailable, score: unavailable, homework: unavailable, fee: unavailable, insight: unavailable };

function item(studentId: string, fullName: string, enrollmentStatus: string) {
  return { studentId, fullName, email: `${studentId}@example.com`, enrollmentStatus, joinedAt: '2026-09-01T00:00:00Z', metrics };
}

function response(): ClassStudentsListResponseDto {
  return {
    classId: 'class-1', className: 'Toán 11', page: 1, pageSize: 20, totalCount: 3,
    summary: { totalStudents: 1, activeCount: 1, inactiveCount: 0, avgAttendance: unavailable, avgScore: unavailable },
    items: [
      item('s-active', 'An Active', 'Active'),
      item('s-unknown', 'Bình Unknown', 'Rejected'),
      item('s-pending', 'Minh Pending', 'Pending'),
    ],
  };
}

describe('teacher student list with pending students', () => {
  it('maps Pending, skips unknown statuses instead of failing, and puts pending students first', () => {
    const data = normalizeTeacherStudentList(response());

    expect(data.items.map((row) => row.studentId)).toEqual(['s-pending', 's-active']);
    expect(data.items[0].enrollmentLabel).toBe('Chờ duyệt');
  });

  it('shows approve and reject buttons for pending rows and does not open the detail', () => {
    const data = normalizeTeacherStudentList(response());
    const onOpen = vi.fn();
    const onApprove = vi.fn();
    render(
      <StudentTable
        students={data.items}
        onOpen={onOpen}
        onOpenChangeClass={vi.fn()}
        onOpenRemoveStudent={vi.fn()}
        pendingActions={{ processingStudentIds: new Set(), onApprove, onReject: vi.fn() }}
      />,
    );

    expect(screen.getByText('Chờ duyệt')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt' }));
    expect(onApprove).toHaveBeenCalledWith(expect.objectContaining({ studentId: 's-pending' }));
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Từ chối' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Thao tác với/ })).toHaveLength(1);
  });
});
