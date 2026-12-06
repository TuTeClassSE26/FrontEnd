import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getStudentSessionAttendance } from '@/features/classes/api/studentProgress.api';
import { StudentOverviewTab } from '@/features/classes/components/students/StudentOverviewTab';
import { TeacherStudentDetailModal } from '@/features/classes/components/students/TeacherStudentDetailModal';
import {
  useAssignmentAnalysis,
  useGenerateAssessmentComment,
  useStudentReview,
  useStudentClassNotes,
  useStudentClassNotesMutations,
  useStudentOverview,
} from '@/features/classes/hooks/useStudentAssessment';
import type { TeacherStudentDetail } from '@/features/classes/types/classStudent.types';
import { useScheduleCalendar, useScheduleSessionDetail } from '@/features/schedules';
import type { ScheduleSessionDetailDto } from '@/features/schedules';

vi.mock('@/features/schedules', () => ({
  useScheduleCalendar: vi.fn(),
  useScheduleSessionDetail: vi.fn(),
}));

vi.mock('@/features/learning-path', () => ({
  TeacherLearningPathTab: (props: { classId: string; studentId: string; studentName: string }) => (
    <div data-testid="learning-path-tab">{`${props.classId}|${props.studentId}|${props.studentName}`}</div>
  ),
}));

vi.mock('@/features/classes/api/studentProgress.api', () => ({
  getStudentSessionAttendance: vi.fn(),
}));

vi.mock('@/features/classes/hooks/useStudentAssessment', () => ({
  useStudentOverview: vi.fn(),
  useAssignmentAnalysis: vi.fn(),
  useGenerateAssessmentComment: vi.fn(),
  useStudentReview: vi.fn(),
  useStudentClassNotes: vi.fn(),
  useStudentClassNotesMutations: vi.fn(),
}));

const detail: TeacherStudentDetail = {
  classId: 'class-1',
  className: 'Toán 9A',
  gradeLevel: 'Grade9',
  studentId: 'student-1',
  fullName: 'Bảo Khang',
  email: 'bao@example.com',
  phone: null,
  avatarUrl: null,
  initials: 'BK',
  enrollmentStatus: 'Active',
  enrollmentLabel: 'Đang học',
  joinedAt: '2026-08-16T00:00:00Z',
  profile: {
    dateOfBirth: null,
    schoolName: null,
    parentName: null,
    parentPhone: null,
  },
  summary: {
    score: { available: false },
    attendance: { available: false },
    rank: { available: false },
  },
  tabs: {
    overview: { available: false },
    progress: { available: false },
    homework: { available: false },
    messages: { available: false },
    tuition: { available: false },
    notes: { available: false },
  },
};

const sessionDetails: Record<string, Pick<ScheduleSessionDetailDto, 'lesson' | 'assignments'>> = {
  'session-1': {
    lesson: { lessonId: 'lesson-1', title: 'Phương trình bậc nhất' },
    assignments: [{
      assignmentId: 'assignment-1',
      title: 'detoan1trang',
      isExam: false,
      assignmentType: null,
      deadline: null,
      durationMinutes: null,
      totalScore: null,
      status: 'Published',
      submittedCount: null,
      totalStudentCount: null,
    }],
  },
  'session-2': {
    lesson: { lessonId: 'lesson-2', title: 'Ôn tập' },
    assignments: [],
  },
};

const noteMutations = {
  createMutation: { mutateAsync: vi.fn(), isPending: false },
  updateMutation: { mutateAsync: vi.fn(), isPending: false },
  deleteMutation: { mutateAsync: vi.fn(), isPending: false },
};

function renderPopup(initialTab?: 'overview' | 'notes') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return render(
    <TeacherStudentDetailModal
      detail={detail}
      isLoading={false}
      error={null}
      initialTab={initialTab}
      attendanceCounts={{ presentSessions: 20, completedSessions: 27 }}
      onClose={vi.fn()}
      onRetry={vi.fn()}
    />,
    { wrapper },
  );
}

describe('teacher student detail popup', () => {
  beforeEach(() => {
    vi.mocked(useStudentOverview).mockReturnValue({
      data: {
        averageScore: null,
        academicLevel: null,
        trend: 'Insufficient',
        scoreDelta: null,
        strengths: [],
        weaknesses: [],
        points: [],
        aiInputHash: '',
        savedComment: null,
        savedInsights: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useStudentOverview>);
    vi.mocked(useAssignmentAnalysis).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAssignmentAnalysis>);
    vi.mocked(useGenerateAssessmentComment).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useGenerateAssessmentComment>);
    vi.mocked(useStudentReview).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useStudentReview>);
    vi.mocked(useStudentClassNotes).mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useStudentClassNotes>);
    vi.mocked(useStudentClassNotesMutations).mockReturnValue(noteMutations);

    vi.mocked(useScheduleCalendar).mockReturnValue({
      data: {
        dateRange: { startDate: '2026-08-16', endDate: '2026-11-03' },
        classes: [],
        sessions: [
          {
            sessionId: 'session-1',
            classId: 'class-1',
            className: 'Toán 9A',
            startDateTime: '2026-10-01T01:00:00Z',
            endDateTime: '2026-10-01T02:00:00Z',
            isOnline: false,
            status: 'Completed',
          },
          {
            sessionId: 'session-2',
            classId: 'class-1',
            className: 'Toán 9A',
            startDateTime: '2026-10-20T01:00:00Z',
            endDateTime: '2026-10-20T02:00:00Z',
            isOnline: false,
            status: 'Completed',
          },
        ],
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useScheduleCalendar>);
    vi.mocked(useScheduleSessionDetail).mockImplementation((sessionId) => ({
      data: sessionId ? sessionDetails[sessionId] : undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    }) as unknown as ReturnType<typeof useScheduleSessionDetail>);
    vi.mocked(getStudentSessionAttendance).mockResolvedValue('Present');
  });

  it('opens on the overview tab with the student identity and overview KPIs', () => {
    renderPopup();

    expect(screen.getByRole('heading', { name: 'Bảo Khang' })).toBeInTheDocument();
    expect(screen.getByText('Toán 9A · Khối 9')).toBeInTheDocument();
    expect(screen.getByText('/ 10')).toBeInTheDocument();
    expect(screen.getByText('Chưa đủ dữ liệu')).toBeInTheDocument();
    expect(screen.getByText('7 buổi vắng')).toBeInTheDocument();
    expect(screen.getByText('Chọn một điểm trên biểu đồ để xem chi tiết bài')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nhận xét' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Tạo lại đánh giá' })).not.toBeInTheDocument();
    const dateInputs = screen.getAllByLabelText('Khoảng thời gian đang xem');
    expect(dateInputs).toHaveLength(2);
    dateInputs.forEach((input) => expect(input).toBeDisabled());
    expect(screen.getByRole('tab', { name: /Tổng quan/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows real attendance and session detail, then clears the assignment analysis', async () => {
    renderPopup();
    fireEvent.click(screen.getByRole('tab', { name: /Quá trình học tập/ }));

    expect(screen.getByLabelText('Đi học 74%')).toBeInTheDocument();
    expect(screen.getByText('20/27 buổi')).toBeInTheDocument();
    expect(screen.getByText('Buổi 1')).toBeInTheDocument();
    expect(screen.getByText('Chọn một buổi học để xem chi tiết bài tập.')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Buổi 1'));
    expect(screen.getByText('Nội dung: Phương trình bậc nhất')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /detoan1trang/ })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Đi học')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /detoan1trang/ }));
    expect(screen.getByRole('heading', { name: /Chi tiết bài tập/ })).toBeInTheDocument();
    expect(screen.getByText('Chưa có dữ liệu')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Buổi 2'));
    expect(screen.queryByRole('heading', { name: /Chi tiết bài tập/ })).not.toBeInTheDocument();
    expect(screen.getByText('Buổi này chưa có bài tập.')).toBeInTheDocument();
  });

  it('shows the learning path tab for this student', () => {
    renderPopup();
    fireEvent.click(screen.getByRole('tab', { name: /Lộ trình/ }));

    expect(screen.getByTestId('learning-path-tab')).toHaveTextContent('class-1|student-1|Bảo Khang');
    expect(screen.queryByText('Chưa có dữ liệu từ Backend cho nội dung này.')).not.toBeInTheDocument();
  });

  it('loads notes from the API and enables save when the form is valid', () => {
    renderPopup();
    fireEvent.click(screen.getByRole('tab', { name: /Ghi chú/ }));

    expect(screen.getByText('Thêm ghi chú đầu tiên cho học sinh này.')).toBeInTheDocument();
    expect(screen.getByLabelText('Tìm trong ghi chú')).not.toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Thêm ghi chú/ }));
    expect(screen.getByRole('heading', { name: /Thêm ghi chú/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lưu ghi chú' })).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText(/Nhập tiêu đề ngắn/), {
      target: { value: 'Cần luyện thêm' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Nhập nhận xét/), {
      target: { value: 'Học sinh cần chú ý trình bày.' },
    });
    expect(screen.getByRole('button', { name: 'Lưu ghi chú' })).not.toBeDisabled();
  });

  it('opens directly on the notes tab when requested', () => {
    renderPopup('notes');
    expect(screen.getByRole('tab', { name: /Ghi chú/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Thêm ghi chú đầu tiên cho học sinh này.')).toBeInTheDocument();
  });
});

/** Strength/weakness topics start collapsed behind "Xem danh sách (n)". */
function openTopicLists() {
  for (const toggle of screen.getAllByRole('button', { name: /Xem danh sách/ })) {
    fireEvent.click(toggle);
  }
}

describe('overview insight evaluation', () => {
  it('keeps the old topics and asks for a new evaluation when the current one is stale', () => {
    render(
      <StudentOverviewTab
        insights={{
          status: 'ready',
          isStale: true,
          strengths: [{ topicName: 'Giải phương trình bậc nhất', correctRate: 0.9 }],
          weaknesses: [{ topicName: 'Bất đẳng thức', correctRate: 0.45 }],
        }}
      />,
    );

    expect(screen.getByText('Đã có dữ liệu mới. Nhấn Nhận xét để cập nhật.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Nhận xét/ })).toHaveClass('is-stale');
    openTopicLists();
    expect(screen.getByText('Giải phương trình bậc nhất')).toBeInTheDocument();
    expect(screen.queryByText('90%')).not.toBeInTheDocument();
    expect(screen.getByText('Bất đẳng thức')).toBeInTheDocument();
    expect(screen.queryByText('45%')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tạo đánh giá' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mạnh\/yếu/ })).not.toBeInTheDocument();
  });

  it('shows overview strengths/weaknesses and enables AI evaluation when graded points exist', () => {
    const mutate = vi.fn();
    vi.mocked(useStudentOverview).mockReturnValue({
      data: {
        averageScore: 8.2,
        academicLevel: 'Good',
        trend: 'Up',
        scoreDelta: 0.5,
        strengths: [{ topicName: 'Phương trình bậc nhất', correctRate: 0.88 }],
        weaknesses: [{ topicName: 'Bất đẳng thức', correctRate: 0.4 }],
        points: [
          {
            assignmentId: 'a1',
            title: 'KT 1',
            gradedAt: '2026-10-01T10:00:00Z',
            score: 8,
          },
        ],
        aiInputHash: 'hash-current',
        savedComment: null,
        savedInsights: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useStudentOverview>);
    vi.mocked(useStudentReview).mockReturnValue({
      mutate,
      isPending: false,
    } as unknown as ReturnType<typeof useStudentReview>);

    renderPopup();

    openTopicLists();
    expect(screen.getByText('Phương trình bậc nhất')).toBeInTheDocument();
    expect(screen.queryByText('88%')).not.toBeInTheDocument();
    expect(screen.getByText('Bất đẳng thức')).toBeInTheDocument();
    expect(screen.queryByText('40%')).not.toBeInTheDocument();
    const createButton = screen.getByRole('button', { name: 'Nhận xét' });
    expect(createButton).not.toBeDisabled();
    fireEvent.click(createButton);
    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it('shows saved AI comment and a stale regen control when input hash drifts', () => {
    const mutate = vi.fn();
    vi.mocked(useStudentOverview).mockReturnValue({
      data: {
        averageScore: 7,
        academicLevel: 'Fair',
        trend: 'Stable',
        scoreDelta: 0,
        strengths: [{ topicName: 'Căn thức', correctRate: 0.8 }],
        weaknesses: [],
        points: [
          {
            assignmentId: 'a7',
            title: 'KT căn',
            gradedAt: '2026-10-20T10:00:00Z',
            score: 7,
          },
        ],
        aiInputHash: 'hash-new',
        savedComment: {
          inputHash: 'hash-old',
          generatedAt: '2026-10-18T10:00:00Z',
          output: { nhanXetChung: 'Em tiến bộ rõ ở phần căn thức.' },
        },
        savedInsights: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useStudentOverview>);
    vi.mocked(useStudentReview).mockReturnValue({
      mutate,
      isPending: false,
    } as unknown as ReturnType<typeof useStudentReview>);

    renderPopup();

    expect(screen.getByText('Em tiến bộ rõ ở phần căn thức.')).toBeInTheDocument();
    expect(screen.getByText('Đã có dữ liệu mới. Nhấn Nhận xét để cập nhật.')).toBeInTheDocument();
    const regen = screen.getByRole('button', { name: /Nhận xét/ });
    expect(regen).toHaveClass('is-stale');
    fireEvent.click(regen);
    expect(mutate).toHaveBeenCalledTimes(1);
  });
});
