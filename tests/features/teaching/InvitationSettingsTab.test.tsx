import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { InvitationSettingsTab } from '../../../src/features/teaching/class-settings/components/InvitationSettingsTab';
import { QUERY_KEYS } from '../../../src/shared/constants/queryKeys';
import { server } from '../../mocks/server';

import { useInvitationFlow } from '../../../src/features/teaching/class-settings/hooks/useInvitationFlow';

function TestTabWrapper({ classId }: { classId: string }) {
  const flow = useInvitationFlow(classId);
  return <InvitationSettingsTab flow={flow} classId={classId} />;
}

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
}

function renderWithQuery(classId: string, queryClient = createTestQueryClient()) {
  return render(
    <QueryClientProvider client={queryClient}>
      <TestTabWrapper classId={classId} />
    </QueryClientProvider>,
  );
}

describe('InvitationSettingsTab Component', () => {
  const classId = 'test-class-invite-id';

  const mockInvitationsList = {
    classId,
    className: 'Lớp Toán 9A',
    items: [
      {
        invitationId: 'inv-active',
        classId,
        inviteCode: '12345678',
        inviteToken: 'tok1',
        inviteLink: 'http://localhost:8081/join-class?token=tok1',
        maxUses: 10,
        usedCount: 3,
        expiresAt: '2099-08-20T03:00:00Z',
        isActive: true,
        createdByUserId: 'u1',
        createdAt: '2026-08-13T03:00:00Z',
      },
      {
        invitationId: 'inv-maxed',
        classId,
        inviteCode: '87654321',
        inviteToken: 'tok2',
        inviteLink: 'http://localhost:8081/join-class?token=tok2',
        maxUses: 5,
        usedCount: 5,
        expiresAt: null,
        isActive: true,
        createdByUserId: 'u1',
        createdAt: '2026-08-12T03:00:00Z',
      },
      {
        invitationId: 'inv-disabled',
        classId,
        inviteCode: '99998888',
        inviteToken: 'tok3',
        inviteLink: 'http://localhost:8081/join-class?token=tok3',
        maxUses: null,
        usedCount: 1,
        expiresAt: null,
        isActive: false,
        createdByUserId: 'u1',
        createdAt: '2026-08-11T03:00:00Z',
      },
    ],
  };

  beforeEach(() => {
    server.resetHandlers();
    server.use(
      http.get(`http://localhost:8080/api/classes/${classId}/invitations`, () => {
        return HttpResponse.json(mockInvitationsList);
      }),
    );
  });

  it('tải và render danh sách mã tham gia khớp với dữ liệu API', async () => {
    renderWithQuery(classId);

    expect(await screen.findByText('12345678')).toBeInTheDocument();
    expect(screen.getByText('87654321')).toBeInTheDocument();
    expect(screen.getByText('99998888')).toBeInTheDocument();

    // Badges
    expect(screen.getByText('Đang hoạt động')).toBeInTheDocument();
    expect(screen.getByText('Hết lượt dùng')).toBeInTheDocument();
    expect(screen.getByText('Đã vô hiệu hóa')).toBeInTheDocument();
  });

  it('không dùng nhầm cache mã đang hoạt động của trang tổng quan làm cache danh sách', async () => {
    let getCount = 0;
    server.use(
      http.get(`http://localhost:8080/api/classes/${classId}/invitations`, () => {
        getCount += 1;
        return HttpResponse.json(mockInvitationsList);
      }),
    );

    const queryClient = createTestQueryClient();
    queryClient.setQueryData(QUERY_KEYS.teacherClassActiveInvitation(classId), {
      invitationId: 'inv-active',
      classId,
      inviteCode: '12345678',
      inviteLink: 'http://localhost:8081/join-class?token=tok1',
      expiresAt: null,
      createdAt: '2026-08-13T03:00:00Z',
    });

    renderWithQuery(classId, queryClient);

    expect(await screen.findByText('12345678')).toBeInTheDocument();
    expect(getCount).toBe(1);
  });

  it('tạo mã đầu tiên và hiển thị ngay trong danh sách mà không cần reload', async () => {
    const user = userEvent.setup();
    let postPayload: unknown = null;
    let getCount = 0;
    let items: typeof mockInvitationsList.items = [];

    server.use(
      http.get(`http://localhost:8080/api/classes/${classId}/invitations`, () => {
        getCount += 1;
        return HttpResponse.json({ ...mockInvitationsList, items });
      }),
      http.post(`http://localhost:8080/api/classes/${classId}/invitations`, async ({ request }) => {
        postPayload = await request.json();
        const createdInvitation = {
          invitationId: 'inv-newly-created',
          classId,
          inviteCode: '11223344',
          inviteToken: 'tok-new',
          inviteLink: 'http://localhost:8081/join-class?token=tok-new',
          maxUses: 15,
          usedCount: 0,
          expiresAt: null,
          isActive: true,
          createdByUserId: 'u1',
          createdAt: '2026-08-14T03:00:00Z',
        };
        items = [createdInvitation];
        return HttpResponse.json(createdInvitation, { status: 201 });
      }),
    );

    renderWithQuery(classId);

    expect(await screen.findByText('Chưa có mã lời mời nào cho lớp học này.')).toBeInTheDocument();

    // Fill form
    const maxUsesInput = screen.getByLabelText(/Giới hạn lượt dùng/i);
    await user.type(maxUsesInput, '15');

    // Submit
    const createBtn = screen.getByRole('button', { name: /Tạo mã mới/i });
    await user.click(createBtn);

    await waitFor(() => {
      expect(postPayload).toEqual({
        maxUses: 15,
        expiresAt: null,
      });
    });
    expect(await screen.findByText('11223344')).toBeInTheDocument();
    await waitFor(() => expect(getCount).toBeGreaterThanOrEqual(2));
  });

  it('mở modal chỉnh sửa và gửi PUT request cập nhật', async () => {
    const user = userEvent.setup();
    let putPayload: unknown = null;

    server.use(
      http.put(
        `http://localhost:8080/api/classes/${classId}/invitations/inv-active`,
        async ({ request }) => {
          putPayload = await request.json();
          return HttpResponse.json({
            ...mockInvitationsList.items[0],
            maxUses: 30,
          });
        },
      ),
    );

    renderWithQuery(classId);

    await screen.findByText('12345678');

    // Click "Chỉnh sửa" on the first row
    const editBtns = screen.getAllByRole('button', { name: 'Chỉnh sửa' });
    await user.click(editBtns[0]);

    // Check modal opened
    expect(await screen.findByRole('dialog', { name: 'Chỉnh sửa mã mời' })).toBeInTheDocument();

    // Edit input
    const maxUsesModalInput = screen.getByLabelText(/^Giới hạn lượt dùng$/i);
    await user.clear(maxUsesModalInput);
    await user.type(maxUsesModalInput, '30');

    // Click Save
    const saveBtn = screen.getByRole('button', { name: 'Lưu thay đổi' });
    await user.click(saveBtn);

    await waitFor(() => {
      expect(putPayload).toEqual({
        maxUses: 30,
        expiresAt: '2099-08-20T10:00:00+07:00',
        isActive: true,
      });
    });
  });
});
