import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { ClassSettingsScreen } from '../../../src/features/teaching/class-settings/components/ClassSettingsScreen';
import { useClassSettingsFlow } from '../../../src/features/teaching/class-settings/hooks/useClassSettingsFlow';
import { server } from '../../mocks/server';

function TestWrapper({ classId }: { classId: string }) {
  const flow = useClassSettingsFlow(classId);
  return <ClassSettingsScreen flow={flow} />;
}

import { MemoryRouter } from 'react-router-dom';

function renderComponent(classId: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <MemoryRouter initialEntries={[`/teacher/classes/${classId}/settings`]}>
      <QueryClientProvider client={queryClient}>
        <TestWrapper classId={classId} />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

describe('Class Settings Pre-fill Integration', () => {
  beforeEach(() => {
    server.resetHandlers();
  });

  it('pre-fill chính xác dữ liệu cũ từ Backend (Status Completed, PerSession fee, 4 công tắc Switch)', async () => {
    const classId = 'class-prefill-test-1';
    server.use(
      http.get(`http://localhost:8080/api/classes/${classId}/settings`, () => {
        return HttpResponse.json({
          classId,
          className: 'Lớp Lý 11 Chuyên',
          imageUrl: '/uploads/physics.jpg',
          subject: { subjectId: 'sub-phy', subjectName: 'Vật Lý' },
          gradeLevel: 'Grade11',
          description: 'Lớp luyện thi HSG Vật Lý 11',
          feeType: 'PerSession',
          feeAmount: 150000,
          status: 'Completed',
          settings: {
            requireStudentApproval: false,
            allowStudentLeave: true,
            allowStudentViewGrades: true,
            allowFeedActivity: false,
            sessionDurationMinutes: 120,
          },
        });
      }),
    );

    renderComponent(classId);

    // Assert Form Header & Inputs
    expect(await screen.findByRole('heading', { name: /Cài đặt lớp – Lớp Lý 11 Chuyên/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByLabelText(/Tên lớp/)).toHaveValue('Lớp Lý 11 Chuyên');
    });

    expect(screen.getByLabelText(/Môn học/)).toHaveValue('Vật Lý');
    expect(screen.getByLabelText(/Mô tả/)).toHaveValue('Lớp luyện thi HSG Vật Lý 11');

    // Fee
    const perSessionRadio = screen.getByRole('radio', { name: /Theo buổi/i });
    expect(perSessionRadio).toBeChecked();
    expect(screen.getByLabelText(/Số tiền/)).toHaveValue('150.000');

    // Status: Completed option selected
    const completedStatusBtn = screen.getByRole('button', { name: /Hoàn thành/i });
    expect(completedStatusBtn).toHaveClass('selected');

    // Switches
    const switches = screen.getAllByRole('switch');
    // Switch 0: requireStudentApproval (false)
    expect(switches[0]).not.toBeChecked();
    // Switch 1: allowStudentLeave (true)
    expect(switches[1]).toBeChecked();
    // Switch 2: allowStudentViewGrades (true)
    expect(switches[2]).toBeChecked();
    // Switch 3: allowFeedActivity (false)
    expect(switches[3]).not.toBeChecked();
  });

  it('pre-fill chính xác khi Backend trả về định dạng PascalCase (C# convention)', async () => {
    const classId = 'class-pascal-test';
    server.use(
      http.get(`http://localhost:8080/api/classes/${classId}/settings`, () => {
        return HttpResponse.json({
          classId,
          className: 'Lớp Hóa 10A',
          imageUrl: null,
          subject: { subjectId: 'sub-chem', subjectName: 'Hóa Học' },
          gradeLevel: 'Grade10',
          description: null,
          feeType: 'Free',
          feeAmount: 0,
          status: 'Active',
          settings: {
            RequireStudentApproval: true,
            AllowStudentLeave: true,
            AllowStudentViewGrades: false,
            AllowFeedActivity: true,
          },
        });
      }),
    );

    renderComponent(classId);

    await screen.findByRole('heading', { name: /Cài đặt lớp – Lớp Hóa 10A/i });

    await waitFor(() => {
      expect(screen.getByLabelText(/Tên lớp/)).toHaveValue('Lớp Hóa 10A');
    });

    const freeRadio = screen.getByRole('radio', { name: /Miễn phí/i });
    expect(freeRadio).toBeChecked();
    expect(screen.getByLabelText(/Số tiền/)).toHaveValue('0');
    expect(screen.getByLabelText(/Số tiền/)).toBeDisabled();

    // Check switches with PascalCase data
    const switches = screen.getAllByRole('switch');
    // RequireStudentApproval -> true
    expect(switches[0]).toBeChecked();
    // AllowStudentLeave -> true
    expect(switches[1]).toBeChecked();
    // AllowStudentViewGrades -> false
    expect(switches[2]).not.toBeChecked();
    // AllowFeedActivity -> true
    expect(switches[3]).toBeChecked();
  });
});
