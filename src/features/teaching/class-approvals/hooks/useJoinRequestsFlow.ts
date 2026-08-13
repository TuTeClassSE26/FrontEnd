import { message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTeacherClasses } from '../../teacher-classes/hooks/useTeacherClasses';
import { JoinRequestsApiError } from '../types/errors';
import type {
  JoinRequestsFlowController,
  JoinRequestsQuery,
  JoinRequestsSortOption,
  TeacherClassDrawerItem,
} from '../types/join-requests.types';
import {
  useApproveJoinRequestMutation,
  useJoinRequestsQuery,
  useRejectJoinRequestMutation,
} from './useJoinRequests';

const defaultDemoClasses: TeacherClassDrawerItem[] = [
  { id: 'math-9a', name: 'Toán 9A', teacherName: 'Cô Lan', studentCount: 30, pendingApprovalCount: 2, tone: 'amber' },
  { id: 'web-k12', name: 'Web Foundation K12', teacherName: 'Cô Lan', studentCount: 24, pendingApprovalCount: 0, tone: 'blue' },
  { id: 'physics-9a', name: 'Vật lý 9A', teacherName: 'Thầy Minh', studentCount: 28, pendingApprovalCount: 4, tone: 'rose' },
  { id: 'literature-9a', name: 'Ngữ văn 9A', teacherName: 'Cô Hoa', studentCount: 26, pendingApprovalCount: 1, tone: 'violet' },
];

export function useJoinRequestsFlow(classId: string | undefined): JoinRequestsFlowController {
  const navigate = useNavigate();
  const location = useLocation();
  const [messageApi, messageContextHolder] = message.useMessage();
  const safeClassId = classId || '';
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOption, setSortOption] = useState<JoinRequestsSortOption>('newest');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false);
  const [processingStudentIds, setProcessingStudentIds] = useState<Set<string>>(new Set());
  const [actionResults, setActionResults] = useState<
    Map<string, { status: 'Active' | 'Rejected'; updatedAt: string }>
  >(new Map());

  const teacherClassesQuery = useTeacherClasses();

  const classList: TeacherClassDrawerItem[] = useMemo(() => {
    if (teacherClassesQuery.data && teacherClassesQuery.data.length > 0) {
      return teacherClassesQuery.data.map((c, index) => ({
        id: c.classId,
        name: c.className,
        teacherName: 'Giáo viên',
        studentCount: c.studentCount,
        pendingApprovalCount: [2, 0, 4, 1][index % 4],
        tone: c.tone,
      }));
    }
    return defaultDemoClasses;
  }, [teacherClassesQuery.data]);

  useEffect(() => {
    if (!isClassDrawerOpen) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsClassDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isClassDrawerOpen]);

  const queryParams: JoinRequestsQuery = useMemo(
    () => {
      const requestedAtSort =
        sortOption === 'newest'
          ? { sortBy: 'requestedAt' as const, sortDirection: 'desc' as const }
          : { sortBy: 'requestedAt' as const, sortDirection: 'asc' as const };
      return {
        classId: safeClassId,
        q: searchTerm.trim() || undefined,
        status:
          statusFilter === 'pending'
            ? 'Pending'
            : statusFilter === 'approved'
              ? 'Active'
              : statusFilter === 'rejected'
                ? 'Rejected'
                : undefined,
        ...requestedAtSort,
        page,
        pageSize,
      };
    },
    [safeClassId, searchTerm, statusFilter, sortOption, page, pageSize],
  );

  const { data, isLoading, isError, error, refetch } = useJoinRequestsQuery(queryParams);

  const locationClassName = (location.state as { className?: string } | null)?.className;
  const demoClass = classList.find((c: TeacherClassDrawerItem) => c.id === safeClassId);
  const resolvedClassName = data?.className || locationClassName || demoClass?.name || 'Toán 9A';

  const approveMutation = useApproveJoinRequestMutation();
  const rejectMutation = useRejectJoinRequestMutation();

  const handleApprove = async (studentId: string, fullName: string) => {
    if (!safeClassId || processingStudentIds.has(studentId)) return;
    setProcessingStudentIds((prev) => new Set(prev).add(studentId));
    try {
      const res = await approveMutation.mutateAsync({ classId: safeClassId, studentId });
      setActionResults((prev) => {
        const next = new Map(prev);
        next.set(studentId, { status: 'Active', updatedAt: res.updatedAt });
        return next;
      });
      messageApi.success(`Đã duyệt học sinh ${fullName} vào lớp thành công!`);
    } catch (err) {
      if (err instanceof JoinRequestsApiError && err.status === 409) {
        messageApi.warning('Yêu cầu này không còn ở trạng thái chờ duyệt.');
        void refetch();
      } else {
        messageApi.error(err instanceof Error ? err.message : 'Không thể phê duyệt yêu cầu.');
      }
    } finally {
      setProcessingStudentIds((prev) => {
        const next = new Set(prev);
        next.delete(studentId);
        return next;
      });
    }
  };

  const handleReject = async (studentId: string, fullName: string) => {
    if (!safeClassId || processingStudentIds.has(studentId)) return;
    setProcessingStudentIds((prev) => new Set(prev).add(studentId));
    try {
      const res = await rejectMutation.mutateAsync({ classId: safeClassId, studentId });
      setActionResults((prev) => {
        const next = new Map(prev);
        next.set(studentId, { status: 'Rejected', updatedAt: res.updatedAt });
        return next;
      });
      messageApi.info(`Đã từ chối yêu cầu tham gia của học sinh ${fullName}.`);
    } catch (err) {
      if (err instanceof JoinRequestsApiError && err.status === 409) {
        messageApi.warning('Yêu cầu này không còn ở trạng thái chờ duyệt.');
        void refetch();
      } else {
        messageApi.error(err instanceof Error ? err.message : 'Không thể từ chối yêu cầu.');
      }
    } finally {
      setProcessingStudentIds((prev) => {
        const next = new Set(prev);
        next.delete(studentId);
        return next;
      });
    }
  };

  const rawItems = data?.items;
  const items = useMemo(() => {
    if (!rawItems) return [];
    return rawItems.map((item) => {
      const action = actionResults.get(item.studentId);
      if (action) {
        return {
          ...item,
          status: action.status,
          actionResult: action,
        };
      }
      return item;
    });
  }, [rawItems, actionResults]);

  const errorMessage = isError
    ? error instanceof Error
      ? error.message
      : 'Không thể tải danh sách yêu cầu tham gia.'
    : null;

  const selectClass = (targetClassId: string, targetClassName: string) => {
    setIsClassDrawerOpen(false);
    navigate(`/teacher/classes/${encodeURIComponent(targetClassId)}/approval-requests`, {
      state: { className: targetClassName },
    });
  };

  return {
    classId: safeClassId,
    className: resolvedClassName,
    classList,
    isClassDrawerOpen,
    items,
    totalCount: data?.totalCount || 0,
    page: data?.page || page,
    pageSize,
    searchTerm,
    statusFilter,
    sortOption,
    isLoading,
    isError,
    errorMessage,
    processingStudentIds,
    messageContextHolder,
    openClassDrawer: () => setIsClassDrawerOpen(true),
    closeClassDrawer: () => setIsClassDrawerOpen(false),
    selectClass,
    setSearchTerm,
    setStatusFilter: (value) => { setStatusFilter(value); setPage(1); },
    setSortOption: (value) => { setSortOption(value); setPage(1); },
    setPage,
    handleApprove,
    handleReject,
    handleRefetch: () => void refetch(),
    goBack: () => navigate('/teacher/overview'),
  };
}
